import { createServer } from "node:http";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { asNewVisitor, expectAccessible, expectNoSidewaysScroll, register, watchErrors } from "./helpers";

/* Stands in for Gemini: proves our side of the flow, not theirs. */
const answer = {
  isPlant: true,
  findings: [{ condition: "Overwatering", confidence: "medium", evidence: "Yellow leaves and wet soil.", causes: "Roots lack air.", nextSteps: "Check the roots.", needsExpert: false }],
  steps: [{ instruction: "Let the soil dry.", inDays: 0 }], prevention: "Check the soil first.", followUpEveryDays: 5,
};
const standIn = createServer((request, response) => {
  request.resume().on("end", () => response.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] })));
});
test.beforeAll(() => new Promise<void>((done) => void standIn.listen(2627, done)));
test.afterAll(() => new Promise((done) => standIn.close(done)));

test("check a sick plant, follow the plan, and close the case", async ({ page }) => {
  test.setTimeout(90_000);
  await asNewVisitor(page);
  await register(page);
  const errors = watchErrors(page);
  await page.goto("/doctor");
  await page.getByRole("button", { name: "Check my plant" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Tick at least one sign" })).toBeVisible();
  await expectAccessible(page);

  const buffer = await sharp({ create: { width: 300, height: 300, channels: 3, background: "#a8a23a" } }).jpeg().toBuffer();
  await page.getByLabel("Yellow leaves").check();
  await page.getByLabel("How is the soil?").selectOption("wet");
  await page.getByLabel("Photo of the whole plant").setInputFiles({ name: "sick.jpg", mimeType: "image/jpeg", buffer });
  await page.getByLabel(/^Use AI/).check();
  await page.getByRole("button", { name: "Check my plant" }).click();
  await expect(page.getByRole("heading", { name: "Overwatering" })).toBeVisible();
  await expect(page.getByText("Written by AI (Google Gemini)")).toBeVisible();
  await expect(page.getByRole("img", { name: "Case photo 1" })).toBeVisible();
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);

  await page.getByRole("button", { name: "Done: Let the soil dry." }).click();
  await expect(page.getByRole("button", { name: "Undo: Let the soil dry." })).toBeVisible();
  await page.getByLabel("How does it look?").selectOption("better");
  await page.getByRole("button", { name: "Save check-in" }).click();
  await expect(page.getByText("Check-in saved.")).toBeVisible();
  await expect(page.getByText(/^Recovering\. Opened/)).toBeVisible();
  await page.getByRole("button", { name: "Mark as resolved" }).click();
  await expect(page.getByRole("button", { name: "Reopen case" })).toBeVisible();

  // Without AI: the checklist, clearly labelled.
  await page.goto("/doctor");
  await page.getByLabel("Fine webbing or tiny pale dots").check();
  await page.getByRole("button", { name: "Check my plant" }).click();
  await expect(page.getByRole("heading", { name: "Spider mites" })).toBeVisible();
  await expect(page.getByText("From a fixed checklist, not AI.")).toBeVisible();
  await page.getByText("Delete this case").click();
  await page.getByRole("button", { name: "Delete case" }).click();
  await expect(page).toHaveURL("/doctor");
  await expect(page.getByRole("link", { name: "Overwatering" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Spider mites" })).toHaveCount(0);
  expect(errors).toEqual([]);
});
