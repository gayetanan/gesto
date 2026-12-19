import { test, expect } from "@playwright/test";
import { login, USERS, PASSWORD } from "./helpers";
test("forgot-password page never reveals whether the account exists", async ({ page }) => {
  await page.context().addCookies([{ name: "locale", value: "en", url: "http://localhost:3000" }]);
  await page.goto("/forgot-password"); await page.getByPlaceholder("Email").fill("nobody@example.test"); await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If the account exists, a reset link has been sent.")).toBeVisible();
});
test("wrong current password is refused when changing password", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/profile");
  await page.getByPlaceholder("Current password").fill("not-the-password"); await page.getByPlaceholder("New password").fill(PASSWORD + "x");
  await page.getByRole("button", { name: "Change password" }).click(); await expect(page.getByText("Current password is incorrect")).toBeVisible();
});
test("reset link with a bad token is rejected", async ({ page }) => {
  await page.goto(`/reset-password?email=${USERS.admin}&token=${"a".repeat(64)}`); await page.getByPlaceholder("New password").fill("Another-Pass-1"); await page.getByRole("button", { name: "Set password" }).click();
  await expect(page.getByText("Invalid or expired link")).toBeVisible();
});
