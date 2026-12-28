import { expect, test } from "@playwright/test";
import { asNewVisitor, expectAccessible, mailSink, PASSWORD, register } from "./helpers";

test("a forgotten password can be replaced by email", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "Same flow at every size");
  await asNewVisitor(page);
  const sink = await mailSink();
  try {
    const email = await register(page);
    await context.clearCookies();
    await page.goto("/forgot-password");
    await expectAccessible(page);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByRole("status")).toContainText("on its way");

    await expect.poll(() => sink.messages.length).toBe(1);
    // Undo quoted-printable encoding before picking out the link.
    const body = sink.messages[0].replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    const url = body.match(/http:\/\/localhost:3100\/api\/auth\/reset-password\/\S+/)![0];

    await page.goto(url);
    await expectAccessible(page);
    await page.getByLabel("New password").fill("a-brand-new-password");
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page).toHaveURL("/login?reset=done");

    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /invalid/i })).toBeVisible();
    await page.getByLabel("Password").fill("a-brand-new-password");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Ana" })).toBeVisible();

    await page.goto(url); // A link works once.
    await expect(page.getByText("invalid or has expired")).toBeVisible();
  } finally {
    await sink.close();
  }
});
