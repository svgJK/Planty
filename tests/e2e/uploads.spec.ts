import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { asNewVisitor, register, watchErrors } from "./helpers";

test("large photos are handled, not crashed on", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Same behaviour at every size");
  test.setTimeout(90_000);
  await asNewVisitor(page);
  await register(page);
  await page.goto("/plants/new");
  await page.getByLabel("Name", { exact: true }).fill("Big");
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Big" })).toBeVisible();
  const errors = watchErrors(page);

  // Noise does not compress, so this is a real picture of about 12 MB, like a phone photo.
  const big = await sharp(randomBytes(2000 * 2000 * 3), { raw: { width: 2000, height: 2000, channels: 3 } }).png().toBuffer();
  await page.getByLabel("Add a photo").setInputFiles({ name: "phone.png", mimeType: "image/png", buffer: big });
  await page.getByRole("button", { name: "Upload photo" }).click();
  await expect(page.getByText("Photo added.")).toBeVisible({ timeout: 20_000 });

  // Too big and not a picture: refused politely, and the page still works.
  await page.getByLabel("Add a photo").setInputFiles({ name: "film.jpg", mimeType: "image/jpeg", buffer: randomBytes(12 * 1024 * 1024) });
  await page.getByRole("button", { name: "Upload photo" }).click();
  await expect(page.getByText("Photos can be at most 8 MB")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Big, added/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});
