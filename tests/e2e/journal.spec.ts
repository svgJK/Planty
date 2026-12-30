import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { asNewVisitor, expectAccessible, expectNoSidewaysScroll, register, watchErrors } from "./helpers";

const picture = async (g: number) => ({
  name: "p.jpg", mimeType: "image/jpeg",
  buffer: await sharp({ create: { width: 60, height: 60, channels: 3, background: { r: 30, g, b: 60 } } }).jpeg().toBuffer(),
});

test("journal, growth, photo comparison and collections", async ({ page }) => {
  await asNewVisitor(page);
  await register(page);
  const errors = watchErrors(page);
  await page.goto("/plants/new");
  await page.getByLabel("Name", { exact: true }).fill("Fern");
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fern" })).toBeVisible();
  for (const g of [90, 160]) {
    await page.getByLabel("Add a photo").setInputFiles(await picture(g));
    await page.getByRole("button", { name: "Upload photo" }).click();
    await expect(page.locator("img")).toHaveCount(g === 90 ? 1 : 2);
  }

  await page.getByRole("link", { name: "Journal and growth" }).click();
  for (const height of ["10", "14"]) {
    await page.getByLabel("Kind").selectOption("growth");
    await page.getByLabel("Height (cm)").fill(height);
    await page.getByRole("button", { name: "Add to journal" }).click();
    await expect(page.getByRole("cell", { name: `${height} cm`, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("cell", { name: "+4 cm" })).toBeVisible();
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByRole("figure")).toHaveCount(2);
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Remove entry" }).first().click();
  await expect(page.getByRole("button", { name: "Remove entry" })).toHaveCount(1);

  await page.goto("/plants/collections");
  await page.getByLabel("Name").fill("Balcony");
  await page.getByRole("button", { name: "Create collection" }).click();
  await page.getByRole("button", { name: "Add to collection" }).click();
  await expect(page.getByRole("button", { name: "Take out Fern" })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Take out Fern" }).click();
  await expect(page.getByText("No plants here yet.")).toBeVisible();
  await page.getByText("Delete this collection").click();
  await page.getByRole("button", { name: "Delete Balcony" }).click();
  await expect(page.getByText("No collections yet.")).toBeVisible();
  expect(errors).toEqual([]);
});
