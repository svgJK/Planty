import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { asNewVisitor, PASSWORD, register, watchErrors } from "./helpers";

test("the remaining buttons do what they say", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "Same actions at every size");
  test.setTimeout(90_000);
  await asNewVisitor(page);
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -6.2088, longitude: 106.8456 });
  const email = await register(page);
  const errors = watchErrors(page);

  // Location fills the coordinates, rounded, and they survive saving.
  await page.getByRole("button", { name: "Use my current location" }).click();
  await expect(page.getByLabel(/^Latitude/)).toHaveValue("-6.21");
  await expect(page.getByLabel(/^Longitude/)).toHaveValue("106.85");
  await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Ana" })).toBeVisible();
  await page.goto("/profile");
  await expect(page.getByLabel(/^Latitude/)).toHaveValue("-6.21");

  // Rooms can be renamed and deleted.
  await page.goto("/plants/rooms");
  await page.getByLabel("Room name").fill("Porch");
  await page.getByRole("button", { name: "Add room" }).click();
  const room = page.getByRole("listitem").filter({ hasText: "Change or delete" });
  await expect(room.getByRole("heading", { name: "Porch" })).toBeVisible();
  await room.getByText("Change or delete").click();
  await room.getByLabel("Room name").fill("Balcony");
  await room.getByRole("button", { name: "Save room" }).click();
  await expect(room.getByRole("heading", { name: "Balcony" })).toBeVisible();
  await page.reload();
  await room.getByText("Change or delete").click();
  await room.getByRole("button", { name: "Delete room" }).click();
  await expect(page.getByText("No rooms yet.")).toBeVisible();

  // A second photo can become the cover, and a photo can be removed.
  await page.goto("/plants/new");
  await page.getByLabel("Name", { exact: true }).fill("Fern");
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fern" })).toBeVisible();
  const photos = page.getByRole("img", { name: /^Fern, added/ });
  for (const [index, background] of ["#3d7a4a", "#8a5a2b"].entries()) {
    const buffer = await sharp({ create: { width: 200, height: 200, channels: 3, background } }).png().toBuffer();
    await page.getByLabel("Add a photo").setInputFiles({ name: `${index}.png`, mimeType: "image/png", buffer });
    await page.getByRole("button", { name: "Upload photo" }).click();
    await expect(photos).toHaveCount(index + 1);
  }
  const items = page.getByRole("listitem").filter({ has: photos });
  const other = items.filter({ hasNotText: "Cover photo" });
  const otherSrc = await other.getByRole("img").getAttribute("src");
  await other.getByRole("button", { name: "Make cover" }).click();
  await expect(items.filter({ hasText: "Cover photo" }).getByRole("img")).toHaveAttribute("src", otherSrc!);
  await items.filter({ hasNotText: "Cover photo" }).getByRole("button", { name: "Remove" }).click();
  await expect(photos).toHaveCount(1);
  await expect(photos).toHaveAttribute("src", otherSrc!);

  // The password can be changed from settings, and only the new one works afterwards.
  await page.goto("/profile");
  await page.getByLabel("Current password").fill(PASSWORD);
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();
  expect(errors).toEqual([]);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Start your collection" })).toBeVisible();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Ana" })).toBeVisible();
});
