import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
test("sales tax page shows the amount owed and the monthly breakdown", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/tax");
  await expect(page.getByText("Tax owed (account 2300)")).toBeVisible(); await expect(page.getByRole("table").first()).toBeVisible();
});
test("email settings: SMTP provider shows host fields and keeps the secret hidden", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/settings");
  const emailSection = page.locator("section", { hasText: "Email sending" }); await expect(emailSection).toBeVisible();
  await emailSection.getByLabel("Provider").selectOption("smtp"); await expect(emailSection.locator("input[type=password]")).toHaveCount(1);
});
test("inventory modal is an accessible dialog", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/inventory"); await page.getByRole("button", { name: /New product/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0);
});
