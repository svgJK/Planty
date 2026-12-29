import { expect, test } from "@playwright/test";
import { asNewVisitor, expectAccessible, register, watchErrors } from "./helpers";

test("find a plant, add it, and look after it", async ({ page }) => {
  test.setTimeout(90_000);
  await asNewVisitor(page);
  await register(page);
  const errors = watchErrors(page);

  await page.goto("/discover");
  await page.getByLabel("Search plants").fill("swiss cheese");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("link", { name: "Swiss cheese plant" }).click();
  await expect(page.getByText("Toxic to cats and dogs")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("link", { name: "Add to my plants" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Monty");
  await page.getByRole("button", { name: "Add plant" }).click();

  await expect(page.getByText(/Check the soil about every/)).toBeVisible();
  await expect(page.getByText("A better estimate needs: pot size")).toBeVisible();
  await expectAccessible(page);

  // Due today, then done: it moves on and is remembered.
  await page.goto("/");
  await page.getByRole("button", { name: "Done: Check the soil: Monty" }).click();
  await expect(page.getByRole("button", { name: "Done: Check the soil: Monty" })).toHaveCount(0);
  await page.goto("/schedule");
  await expect(page.getByRole("heading", { name: "Coming up" })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("link", { name: "Monty" }).first().click();
  await expect(page.getByText(/: Watering, done/)).toBeVisible();

  // A dry report brings the check back to today; a custom task and an interval stick.
  await page.getByRole("button", { name: "Dry", exact: true }).click();
  await expect(page.getByRole("button", { name: "Done: Check the soil" })).toBeVisible();
  await page.getByRole("button", { name: "Tomorrow: Check the soil" }).click();
  await expect(page.getByRole("button", { name: "Done: Check the soil" })).toHaveCount(0);
  await page.getByText("Change how often, or add a task").click();
  await page.getByLabel("Task", { exact: true }).selectOption("custom");
  await page.getByLabel(/^Name \(for a custom task\)/).fill("Turn the pot");
  await page.getByLabel("Every how many days").fill("14");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Task added.")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Every 14 days." }).getByText("Turn the pot")).toBeVisible();
  await page.getByLabel(/^Feed: days between/).fill("45");
  await page.getByRole("button", { name: "Save Feed" }).click();
  await expect(page.getByText(/Every 45 days\./)).toBeVisible();
  await page.getByRole("button", { name: "Turn off Feed" }).click();
  await expect(page.getByLabel("Feed: days between (off)")).toBeAttached();
  expect(errors).toEqual([]);
});
