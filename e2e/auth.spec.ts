import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe("authentication", () => {
  test("anonymous users are redirected to login", async ({ page }) => { await page.goto("/dashboard/expenses"); await expect(page).toHaveURL(/\/login/); });
  test("wrong password is rejected", async ({ page }) => {
    await page.context().addCookies([{ name: "locale", value: "en", url: "http://localhost:3000" }]);
    await page.goto("/login"); await page.getByPlaceholder("Email").fill(USERS.admin); await page.getByPlaceholder("Password").fill("wrong-password-1");
    await page.getByRole("button", { name: "Sign in" }).click(); await expect(page.getByText("Invalid email or password")).toBeVisible();
  });
  test("admin signs in and out", async ({ page }) => {
    await login(page, USERS.admin); await expect(page.getByText("XYZ Enterprise")).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click(); await expect(page).toHaveURL(/\/login/);
    await page.goto("/dashboard"); await expect(page).toHaveURL(/\/login/);
  });
});
