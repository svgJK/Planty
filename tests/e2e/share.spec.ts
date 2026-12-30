import { expect, test } from "@playwright/test";
import { asNewVisitor, expectAccessible, expectNoSidewaysScroll, newEmail, register, watchErrors } from "./helpers";

test("an owner invites a carer, who joins and does a task", async ({ page, browser }) => {
  await asNewVisitor(page);
  await register(page, "Ana");
  const errors = watchErrors(page);
  await page.goto("/plants/new");
  await page.getByLabel("Name", { exact: true }).fill("Fern");
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fern" })).toBeVisible();

  const email = newEmail();
  await page.goto("/share");
  await page.getByLabel("Their email").fill(email);
  await page.getByRole("button", { name: "Create invitation" }).click();
  const message = await page.getByRole("status").innerText();
  const invitation = new URL(message.match(/https?:\/\/\S+/)![0]);
  const path = invitation.pathname + invitation.search;
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);

  const context = await browser.newContext();
  const ben = await context.newPage();
  await asNewVisitor(ben);
  await ben.goto(path);
  await expect(ben.getByText("invited you to help")).toBeVisible();
  await register(ben, "Ben", email);
  const benErrors = watchErrors(ben);
  await ben.goto(path);
  await ben.getByRole("button", { name: "Accept invitation" }).click();
  await expect(ben.getByText("You have joined")).toBeVisible();
  await expectAccessible(ben);

  // The owner hands the watering to the carer.
  await page.goto("/plants");
  await page.getByRole("link", { name: /Fern/ }).click();
  await page.getByLabel("Who does Check the soil").selectOption({ label: "Ben" });
  await page.getByRole("button", { name: "Assign Check the soil" }).click();
  await expectAccessible(page);

  await ben.goto("/schedule");
  await expect(ben.getByText("Ana's plant. For Ben").first()).toBeVisible();
  await ben.getByRole("button", { name: "Done: Check the soil: Fern" }).click();
  await expect(ben.getByRole("button", { name: "Done: Check the soil: Fern" })).toHaveCount(0);

  await page.goto("/share");
  await page.getByRole("button", { name: "Remove Ben" }).click();
  await expect(page.getByRole("button", { name: "Remove Ben" })).toHaveCount(0);
  await ben.goto("/share");
  await expect(ben.getByText("Nothing is shared with you.")).toBeVisible();
  expect(errors).toEqual([]);
  expect(benErrors).toEqual([]);
  await context.close();
});
