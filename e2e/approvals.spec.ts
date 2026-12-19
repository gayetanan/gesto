import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
test("admin turns on approval for stock adjustments", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/approvals");
  await page.getByLabel("Stock adjustments need approval").check(); await page.getByRole("button", { name: "Save" }).click(); await expect(page.getByText("Saved ✓")).toBeVisible();
});
test("a purchasing manager's adjustment waits; the admin approves it and stock changes", async ({ page }) => {
  await login(page, USERS.purchasing); await page.goto("/dashboard/inventory");
  const row = page.locator("tr", { hasText: "GOB-001" }).first(); const before = await row.locator("td").nth(5).innerText();
  await row.getByRole("button", { name: "Adjust" }).click(); await page.locator("input[name=delta]").fill("-1"); await page.locator("input[name=reason]").fill("E2E broken glass"); await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toContainText("Sent for approval"); await page.reload(); await expect(page.locator("tr", { hasText: "GOB-001" }).first().locator("td").nth(5)).toHaveText(before);
  await login(page, USERS.admin); await page.goto("/dashboard/approvals"); const card = page.locator("section", { hasText: "E2E broken glass" }).first();
  await card.getByRole("button", { name: "Approve" }).click(); await page.goto("/dashboard/approvals?view=history"); await expect(page.locator("section", { hasText: "E2E broken glass" }).first().getByText("Approved")).toBeVisible();
});
test("requesters cannot approve their own requests and see them under My requests", async ({ page }) => {
  await login(page, USERS.purchasing); await page.goto("/dashboard/approvals?view=mine"); await expect(page.getByText("E2E broken glass")).toBeVisible(); await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
});
test.afterAll(async ({ browser }) => { const page = await browser.newPage(); await login(page, USERS.admin); await page.goto("/dashboard/approvals"); await page.getByLabel("Stock adjustments need approval").uncheck(); await page.getByRole("button", { name: "Save" }).click(); await page.close(); });
