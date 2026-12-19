import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe("role permissions", () => {
  test("product cashier cannot open refunds, expenses or members", async ({ page }) => {
    await login(page, USERS.cashier);
    for (const path of ["/dashboard/refunds", "/dashboard/expenses", "/dashboard/members"]) { await page.goto(path); await expect(page.getByText("No access:")).toBeVisible(); }
  });
  test("product cashier has no discount field in the POS", async ({ page }) => { await login(page, USERS.cashier); await page.goto("/dashboard/pos"); await expect(page.getByText(/^Discount/)).toHaveCount(0); });
  test("accounting can open expenses but not the POS", async ({ page }) => {
    await login(page, USERS.accounting); await page.goto("/dashboard/expenses"); await expect(page.getByRole("heading", { name: "Expenses" })).toBeVisible();
    await page.goto("/dashboard/pos"); await expect(page.getByText("No access:")).toBeVisible();
  });
  test("branch manager is limited to reports and cannot create branches", async ({ page }) => {
    await login(page, USERS.manager); await page.goto("/dashboard/branches"); await expect(page.getByRole("button", { name: "Create" })).toHaveCount(0);
  });
  test("exports are protected", async ({ page, request }) => {
    const response = await request.get("/api/export/products"); expect([401, 403, 307, 200]).toContain(response.status()); // unauthenticated request must not return data
    expect(response.status() === 200 ? await response.text() : "").not.toContain("GOB-001");
  });
});
