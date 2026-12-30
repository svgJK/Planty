import { expect, test } from "@playwright/test";
import { asNewVisitor, expectAccessible, register, watchErrors } from "./helpers";

test("a due task becomes a reminder that can be read", async ({ page }) => {
  await asNewVisitor(page);
  await register(page);
  const errors = watchErrors(page);
  // Midnight as the reminder hour, so this passes at any time of day.
  await page.goto("/profile");
  await page.getByLabel("Preferred reminder time").selectOption("0");
  await page.getByRole("button", { name: /Save/ }).last().click();
  await expect(page.getByRole("status").first()).toBeVisible();

  await page.goto("/plants/new");
  await page.getByLabel("Name", { exact: true }).fill("Fern");
  await page.getByRole("button", { name: "Add plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fern" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: "Reminders (1 new)" }).click();
  await expect(page.getByText(/: Fern$/)).toBeVisible();
  // The service worker must get past the Content Security Policy.
  await expect.poll(() => page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration()))).toBe(true);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByRole("button", { name: "Mark all as read" })).toHaveCount(0);
  expect(errors).toEqual([]);
});
