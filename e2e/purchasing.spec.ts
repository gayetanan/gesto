import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test("purchasing manager creates, approves, orders and receives a PO", async ({ page }) => {
  await login(page, USERS.purchasing); await page.goto("/dashboard/purchasing");
  await page.getByRole("button", { name: "+ New PO" }).click();
  await page.locator("select").first().selectOption({ index: 1 }); // supplier
  await page.locator("form select").nth(3).selectOption({ index: 1 }); // first product row
  await page.getByPlaceholder("Quantity").first().fill("5");
  await page.getByRole("button", { name: "Create PO" }).click();
  await expect(page).toHaveURL(/\/dashboard\/purchasing\/.+/);
  await page.getByRole("button", { name: "Submit for approval" }).click(); await page.getByRole("button", { name: "Approve" }).click(); await page.getByRole("button", { name: "Mark as ordered" }).click();
  await page.locator("input[name^=q_]").first().fill("5"); await page.getByRole("button", { name: "Create receipt" }).click();
  await expect(page.getByText("Validated").first()).toBeVisible();
});
