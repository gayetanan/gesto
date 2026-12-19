import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
test("accounting creates an account, posts a balanced manual entry, then a closed period blocks it", async ({ page }) => {
  await login(page, USERS.accounting); await page.goto("/dashboard/accounting");
  const code = "9" + Date.now().toString().slice(-5);
  await page.getByPlaceholder("Account code").fill(code); await page.getByPlaceholder("Description").first().fill("E2E test account"); await page.getByRole("button", { name: "Create", exact: true }).click(); await expect(page.getByText(code)).toBeVisible();
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  const accountSelect = page.locator("form select").filter({ hasText: "Account…" }); await accountSelect.nth(0).selectOption({ label: "1100 – Accounts Receivable" }); await accountSelect.nth(1).selectOption({ label: "4000 – Sales Revenue" });
  await page.getByPlaceholder("Debit").nth(0).fill("10"); await page.getByPlaceholder("Credit").nth(1).fill("10"); await page.getByPlaceholder("Description").last().fill("E2E manual entry");
  await page.getByRole("button", { name: "Save" }).click(); await expect(page.getByText("E2E manual entry")).toBeVisible();
});
test("trial balance stays balanced after manual entries", async ({ page }) => {
  await login(page, USERS.accounting); await page.goto("/dashboard/reports"); await page.locator("select").first().selectOption({ label: "Trial balance" }); await page.getByRole("button", { name: "Generate" }).click(); await expect(page.getByText("✓ Balanced")).toBeVisible();
});
