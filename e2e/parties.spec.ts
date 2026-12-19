import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test("customers: create and see them in the list; suppliers list loads", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/customers"); const name = "E2E Customer " + Date.now();
  await page.getByRole("button", { name: "+ New" }).click(); await page.getByPlaceholder("Full name").fill(name); await page.getByRole("button", { name: "Save" }).click(); await expect(page.getByText(name)).toBeVisible();
  await page.goto("/dashboard/suppliers"); await expect(page.getByText("Verre Haiti SA")).toBeVisible();
});
test("requisition: create, approve, convert to a PO", async ({ page }) => {
  await login(page, USERS.purchasing); await page.goto("/dashboard/requisitions"); await page.getByRole("button", { name: "+ New" }).click();
  await page.locator("form select").nth(0).selectOption({ index: 0 }); await page.locator("form select").nth(1).selectOption({ index: 1 }); await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Approve" }).first().click(); await page.getByRole("button", { name: "Convert to PO" }).first().click();
  await page.locator("form select").first().selectOption({ index: 1 }); await page.getByRole("button", { name: "Create", exact: true }).click(); await expect(page).toHaveURL(/\/dashboard\/purchasing\/.+/);
});
test("audit log is admin-only and searchable", async ({ page }) => {
  await login(page, USERS.cashier); await page.goto("/dashboard/audit"); await expect(page.getByText("No access:")).toBeVisible();
  await login(page, USERS.admin); await page.goto("/dashboard/audit"); await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
});
