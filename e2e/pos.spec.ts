import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test("cashier sells a product with a partial payment and gets a receipt", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/pos");
  await page.getByRole("button", { name: /Goblè vè/ }).click();
  await page.getByRole("button", { name: "+ Partial payment" }).click();
  await page.locator("input[type=number]").last().fill("100");
  await page.getByRole("button", { name: "Complete sale" }).click();
  await expect(page).toHaveURL(/\/dashboard\/pos\/receipt\//);
  await expect(page.getByText("Receipt:")).toBeVisible(); await expect(page.getByText("Thank you for your trust!")).toBeVisible();
});
