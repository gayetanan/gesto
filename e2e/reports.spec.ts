import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe("financial reports", () => {
  for (const type of ["Balance sheet", "Trial balance"]) test(`${type} is balanced`, async ({ page }) => {
    await login(page, USERS.accounting); await page.goto("/dashboard/reports");
    await page.locator("select").first().selectOption({ label: type }); await page.getByRole("button", { name: "Generate" }).click();
    await expect(page.getByText("✓ Balanced")).toBeVisible();
  });
  test("cash flow statement renders and reconciles", async ({ page }) => {
    await login(page, USERS.accounting); await page.goto("/dashboard/reports");
    await page.locator("select").first().selectOption({ label: "Cash flow statement" }); await page.getByRole("button", { name: "Generate" }).click();
    await expect(page.getByText("Operating activities")).toBeVisible(); await expect(page.getByText("✓ Balanced")).toBeVisible();
  });
  test("aging reports render", async ({ page }) => {
    await login(page, USERS.accounting); await page.goto("/dashboard/reports");
    await page.locator("select").first().selectOption({ label: "Accounts payable (aging)" }); await page.getByRole("button", { name: "Generate" }).click(); await expect(page.getByText("90+ days")).toBeVisible();
  });
  for (const [label, text] of [["Expense report", "Monthly trend"], ["Revenue report", "Top items sold"]]) test(`${label} renders`, async ({ page }) => {
    await login(page, USERS.accounting); await page.goto("/dashboard/reports");
    await page.locator("select").first().selectOption({ label }); await page.getByRole("button", { name: "Generate" }).click(); await expect(page.getByText(text)).toBeVisible();
  });
});
