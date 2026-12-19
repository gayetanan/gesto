import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
test("accounting creates an employee, runs payroll, posts and pays it", async ({ page }) => {
  await login(page, USERS.accounting); await page.goto("/dashboard/payroll");
  const code = "E2E" + Date.now().toString().slice(-6);
  await page.getByRole("button", { name: "+ New" }).click();
  await page.getByPlaceholder("Code").fill(code); await page.getByPlaceholder("Full name").fill("E2E Employee"); await page.locator("input[name=hireDate]").fill("2020-01-01"); await page.locator("input[name=baseSalary]").fill("10000"); await page.locator("input[name=deductionPct]").fill("5");
  await page.getByRole("button", { name: "Save" }).click(); await expect(page.getByText("E2E Employee")).toBeVisible();
  await page.locator("input[type=month]").fill("2031-01"); await page.getByRole("button", { name: "New payroll run" }).click(); await expect(page).toHaveURL(/\/dashboard\/payroll\/.+/);
  await page.getByRole("button", { name: "Post (accrue)" }).click(); await expect(page.getByText("Posted").first()).toBeVisible();
  await page.getByRole("button", { name: "Pay net salaries" }).click(); await expect(page.getByText("Net pay paid ✓")).toBeVisible();
});
test("branch managers cannot open payroll", async ({ page }) => { await login(page, USERS.manager); await page.goto("/dashboard/payroll"); await expect(page.getByText("No access:")).toBeVisible(); });
