import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
test("generate variants for a new product; the group cannot hold stock, each variant can", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/inventory"); const sku = "E2E" + Date.now().toString().slice(-6);
  await page.getByRole("button", { name: /New product/ }).click(); await page.locator("input[name=name]").fill("E2E Cap"); await page.locator("input[name=sku]").fill(sku); await page.locator("input[name=sellingPrice]").fill("100");
  await page.getByRole("button", { name: "Save" }).click(); await expect(page.getByText(sku, { exact: true })).toBeVisible();
  const row = page.locator("tr", { hasText: sku }).first(); await row.getByRole("button", { name: "Variants" }).click();
  await page.getByPlaceholder("Option (e.g. Color)").fill("Color"); await page.getByPlaceholder(/Values, comma-separated/).fill("Black, White");
  await page.getByRole("button", { name: "Save" }).click(); await expect(page.getByText("Variants created: 2")).toBeVisible();
  await expect(page.getByText(`${sku}-BLACK`)).toBeVisible(); await expect(page.locator("tr", { hasText: "Has variants" }).filter({ hasText: sku }).getByRole("button", { name: "Stock in" })).toHaveCount(0);
});
test("warehouses page shows the default warehouse; history lists movements with origins", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/warehouses"); await expect(page.getByText("Delmas Reserve")).toBeVisible(); await expect(page.getByText("Default").first()).toBeVisible();
  await page.goto("/dashboard/inventory/history"); await expect(page.getByRole("heading", { name: "Stock movement history" })).toBeVisible(); await expect(page.getByRole("link", { name: "Sale" }).first()).toBeVisible();
});
test("a product with variants is not offered in the POS, its variants are", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/pos"); await expect(page.getByRole("button", { name: /T-shirt ABC – Red \/ M/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^T-shirt ABC TSH/ })).toHaveCount(0);
});
