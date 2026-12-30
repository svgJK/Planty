import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoSidewaysScroll, watchErrors } from "./helpers";

test("read a care guide and get plant suggestions", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/discover");
  await page.getByRole("link", { name: "Care guides" }).click();
  await page.getByRole("link", { name: "Repotting" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Repotting" })).toBeVisible();
  await expect(page.getByRole("link", { name: "UW-Madison Extension: Houseplant Care" })).toBeVisible();
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);

  await page.goto("/discover/recommend");
  await page.getByLabel("Safe for cats and dogs").check();
  await page.getByRole("button", { name: "Show plants" }).click();
  const matches = page.getByRole("list", { name: "Matching plants" });
  await expect(matches.getByRole("link", { name: /Spider plant/ })).toBeVisible();
  await expect(matches.getByRole("link", { name: /Aloe/ })).toHaveCount(0);
  await expectAccessible(page);
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
