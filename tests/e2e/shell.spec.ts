import { expect, test, type Page } from "@playwright/test";
import { NAV_ITEMS } from "../../src/components/shell/nav";

const watchErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
};

test("every section is reachable, with no errors or sideways scrolling", async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto("/");
  for (const item of NAV_ITEMS) {
    if (info.project.name === "mobile" && !item.inBottomBar) {
      await page.getByRole("button", { name: "More" }).click();
      await page.getByRole("dialog").getByRole("link", { name: item.label }).click();
    } else {
      const name = info.project.name === "mobile" ? item.short : item.label;
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true }).click();
    }
    await expect(page).toHaveURL(item.href);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.screenshot({ path: `test-results/shots/${info.project.name}-profile.png`, animations: "disabled" });
  await page.goto("/");
  await page.screenshot({ path: `test-results/shots/${info.project.name}-home.png`, animations: "disabled" });
  expect(errors).toEqual([]);
});

test("health check reaches the database", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ status: "ok", database: "ok" });
});

test("security headers are sent", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});
