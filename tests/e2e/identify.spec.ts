import { createServer } from "node:http";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { asNewVisitor, expectAccessible, register, watchErrors } from "./helpers";

/* Stands in for Pl@ntNet: proves our side of the flow, not theirs. */
const standIn = createServer((request, response) => {
  request.resume().on("end", () => response.end(JSON.stringify({ results: [
    { score: 0.91, species: { scientificNameWithoutAuthor: "Aloe vera", commonNames: ["Aloe"] } },
  ] })));
});
test.beforeAll(() => new Promise<void>((done) => void standIn.listen(2626, done)));
test.afterAll(() => new Promise((done) => standIn.close(done)));

test("identify a photo and add the plant with it", async ({ page }) => {
  await asNewVisitor(page);
  await register(page);
  const errors = watchErrors(page);
  await page.goto("/identify");
  const buffer = await sharp({ create: { width: 300, height: 300, channels: 3, background: "#4c8a4a" } }).jpeg().toBuffer();
  await page.getByLabel("Photo of one plant").setInputFiles({ name: "leaf.jpg", mimeType: "image/jpeg", buffer });
  await page.getByRole("button", { name: "Identify plant" }).click();
  await expect(page.getByText("Likely: 91% match score")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("link", { name: "Add Aloe vera to my plants" }).click();
  await expect(page.getByLabel(/^Scientific name/)).toHaveValue("Aloe vera");
  await page.getByLabel("Name", { exact: true }).fill("Vera");
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Vera" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Vera, added/ })).toBeVisible();
  await expect(page.getByText("Toxic to cats and dogs")).toBeVisible();
  expect(errors).toEqual([]);
});
