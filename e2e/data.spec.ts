import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test("admin exports products as CSV", async ({ page }) => {
  await login(page, USERS.admin); const response = await page.request.get("/api/export/products");
  expect(response.status()).toBe(200); const csv = await response.text(); expect(csv).toContain("sku"); expect(csv).toContain("GOB-001");
});
test("import rejects an invalid file without writing", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/data");
  await page.setInputFiles("input[type=file]", { name: "bad.csv", mimeType: "text/csv", buffer: Buffer.from("name,sku,sellingPrice\nBad,BAD-1,-5\n") });
  await page.getByRole("button", { name: /^Import/ }).click(); await expect(page.getByText("fix these rows")).toBeVisible();
});
