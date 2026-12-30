import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { asNewVisitor, expectAccessible, expectNoSidewaysScroll, register, watchErrors } from "./helpers";

const paper = async (exif?: Record<string, string>) => {
  const image = sharp({ create: { width: 16, height: 16, channels: 3, background: "#fff" } }).jpeg();
  return { name: "paper.jpg", mimeType: "image/jpeg", buffer: await (exif ? image.withExif({ IFD2: exif }) : image).toBuffer() };
};

test("measures a room by camera and by hand", async ({ page }) => {
  await asNewVisitor(page);
  await register(page);
  const errors = watchErrors(page);
  await page.goto("/plants/rooms");
  await page.getByLabel("Room name").fill("Study");
  await page.getByRole("button", { name: "Add room" }).click();
  await page.getByRole("link", { name: "Measure light" }).click();
  await expect(page.getByRole("heading", { name: "Study" })).toBeVisible();

  await page.getByLabel("Estimate with the camera").setInputFiles(await paper());
  await expect(page.getByText("carries no exposure information")).toBeVisible();
  // f/2, 1/250 s, ISO 100 on white paper is about 490 lux: low.
  await page.getByLabel("Estimate with the camera").setInputFiles(await paper({ FNumber: "2/1", ExposureTime: "1/250", ISOSpeedRatings: "100" }));
  await expect(page.getByText("Camera estimate (rough): Low light")).toBeVisible();
  await page.getByRole("button", { name: "Save for this room" }).click();
  await expect(page.getByText("(Camera estimate)")).toBeVisible();

  await page.getByLabel("Or choose the level yourself").selectOption("direct");
  await page.getByRole("button", { name: "Save my judgement" }).click();
  await expect(page.getByText("Now recorded as: Direct sun")).toBeVisible();
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
