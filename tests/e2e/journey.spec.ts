import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { asNewVisitor, expectAccessible, expectNoSidewaysScroll, newEmail, PASSWORD, register, watchErrors } from "./helpers";

test.beforeEach(({ page }) => asNewVisitor(page));

test("sign up, set up, and keep a plant with its room and photo", async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  const check = async () => { await expectAccessible(page); await expectNoSidewaysScroll(page); };

  const email = await register(page);
  await check();
  await page.getByLabel("Measurement units").selectOption("metric");
  await page.getByLabel(/^City or area/).fill("Jakarta");
  await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Ana" })).toBeVisible();
  await check();

  await page.goto("/plants/rooms");
  await page.getByLabel("Room name").fill("Kitchen");
  await page.getByRole("button", { name: "Add room" }).click();
  await expect(page.getByRole("heading", { name: "Kitchen" })).toBeVisible();
  await check();

  // A rejected form says why and keeps what was typed.
  await page.goto("/plants/new");
  await page.getByLabel(/^Scientific name/).fill("Monstera deliciosa");
  await page.getByLabel("Room").selectOption({ label: "Kitchen" });
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByText("Enter a name for your plant")).toBeVisible();
  await expect(page.getByLabel(/^Scientific name/)).toHaveValue("Monstera deliciosa");
  await expect(page.getByLabel("Room").locator("option:checked")).toHaveText("Kitchen");
  await check();

  await page.getByLabel("Name", { exact: true }).fill("Monty");
  await page.getByLabel(/^Pot width/).fill("21");
  await page.getByLabel(/^Date you got it/).fill("2026-03-05");
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Monty" })).toBeVisible();
  await expect(page.getByText("21 cm")).toBeVisible();
  await expect(page.getByText("5 Mar 2026")).toBeVisible();
  const plantUrl = page.url();

  const png = await sharp({ create: { width: 600, height: 400, channels: 3, background: "#3d7a4a" } }).png().toBuffer();
  await page.getByLabel("Add a photo").setInputFiles({ name: "monty.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Upload photo" }).click();
  const photo = page.getByRole("img", { name: /^Monty, added/ });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(600);
  const imagePath = (await photo.getAttribute("src"))!;

  await page.getByLabel("Add a photo").setInputFiles({ name: "not-really.png", mimeType: "image/png", buffer: Buffer.from("hello") });
  await page.getByRole("button", { name: "Upload photo" }).click();
  await expect(page.getByText("Use a JPEG, PNG or WebP photo")).toBeVisible();
  await check();

  await page.getByRole("link", { name: "Edit details" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Monty the Great");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(plantUrl);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Monty the Great" })).toBeVisible();

  await page.goto("/plants?q=deliciosa");
  await expect(page.getByRole("heading", { name: "Monty the Great" })).toBeVisible();
  await check();
  await page.goto("/plants?q=cactus");
  await expect(page.getByText("No plants match.")).toBeVisible();

  await page.goto("/profile");
  await expect(page.getByLabel(/^City or area/)).toHaveValue("Jakarta");
  await page.getByLabel(/^Username/).fill(`ana_${Date.now()}`);
  await page.getByLabel(/^Short bio/).fill("Grows ferns.");
  await page.getByRole("button", { name: "Save account" }).click();
  await expect(page.getByText("Account saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^Short bio/)).toHaveValue("Grows ferns.");
  await check();

  // An unticked reminder stays unticked, on screen and after a reload.
  const misting = page.getByRole("group", { name: "Remind me about" }).getByLabel("Misting");
  await misting.uncheck();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Preferences saved.")).toBeVisible();
  await expect(misting).not.toBeChecked();
  await page.reload();
  await expect(misting).not.toBeChecked();
  expect(errors).toEqual([]);

  // Someone else cannot open the plant, its edit page or its photo.
  const stranger = await browser.newPage({ baseURL });
  await asNewVisitor(stranger);
  await register(stranger, "Ben");
  for (const path of [plantUrl, `${plantUrl}/edit`]) {
    await stranger.goto(path);
    await expect(stranger.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(stranger.getByText("Monty")).toHaveCount(0);
  }
  expect((await stranger.request.get(imagePath)).status()).toBe(404);
  await stranger.close();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Start your collection" })).toBeVisible();
  expect((await page.request.get(imagePath)).status()).toBe(404);
  await page.goto("/plants");
  await expect(page).toHaveURL("/login");
  await expectAccessible(page);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Ana" })).toBeVisible();

  await page.goto(plantUrl);
  await page.getByText("Delete this plant").click();
  await page.getByRole("button", { name: "Delete Monty the Great" }).click();
  await expect(page).toHaveURL("/plants");
  await expect(page.getByText("You have no plants yet.")).toBeVisible();
});

test("repeated wrong passwords are slowed down", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(newEmail());
  await page.getByLabel("Password").fill("wrong-password");
  const attempt = page.getByRole("button", { name: "Log in" });
  for (let i = 0; i < 4; i++) {
    await attempt.click();
    await expect(attempt).toBeEnabled();
  }
  await expect(page.getByRole("alert").filter({ hasText: "Too many attempts" })).toBeVisible();
});
