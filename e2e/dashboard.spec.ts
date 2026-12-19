import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe("role dashboards", () => {
  test("accounting sees finance widgets", async ({ page }) => { await login(page, USERS.accounting); await expect(page.getByText("Cash position")).toBeVisible(); await expect(page.getByText("Revenue vs expenses (6 months)")).toBeVisible(); });
  test("product cashier sees only their own sales widgets", async ({ page }) => { await login(page, USERS.cashier); await expect(page.getByText("Today's sales")).toBeVisible(); await expect(page.getByText("Cash position")).toHaveCount(0); });
  test("service cashier sees service widgets", async ({ page }) => { await login(page, USERS.service); await expect(page.getByText("Today's service revenue")).toBeVisible(); });
  test("purchasing manager sees purchasing widgets", async ({ page }) => { await login(page, USERS.purchasing); await expect(page.getByText("Supplier balances")).toBeVisible(); });
  test("branch manager sees branch operations", async ({ page }) => { await login(page, USERS.manager); await expect(page.getByText("Branch operations")).toBeVisible(); });
});
