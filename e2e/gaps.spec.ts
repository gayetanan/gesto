import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
const PNG_PIXEL = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082", "hex");
test("tables sort when a header is clicked", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/customers"); const nameHeader = page.getByRole("button", { name: "Full name" }); await nameHeader.click(); await expect(page.locator("th[aria-sort=ascending]")).toHaveCount(1);
});
test("sales tax: enabled at 10%, a sale shows the tax line, then disabled", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/settings"); await page.getByLabel("Charge sales tax").check(); await page.locator("section", { hasText: "Sales tax" }).locator("input[type=number]").fill("10");
  await page.locator("section", { hasText: "Sales tax" }).getByRole("button", { name: "Save" }).click(); await expect(page.getByText("Saved ✓").last()).toBeVisible();
  await page.goto("/dashboard/pos"); await page.getByRole("button", { name: /Goblè vè/ }).click(); await expect(page.getByText(/TCA \(10%\)/)).toBeVisible();
  await page.goto("/dashboard/settings"); await page.getByLabel("Charge sales tax").uncheck(); await page.locator("section", { hasText: "Sales tax" }).getByRole("button", { name: "Save" }).click();
});
test("product photo upload shows in the inventory list", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/inventory"); await page.locator("tr", { hasText: "GOB-001" }).first().getByRole("button", { name: "Edit" }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG_PIXEL }); await expect(page.locator("tr", { hasText: "GOB-001" }).first().locator("img")).toBeVisible();
});
test("physical count posts the difference as an adjustment", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/inventory/count"); const row = page.locator("tr", { hasText: "PKG-001" }).first(); const systemQuantity = Number((await row.locator("td").nth(3).innerText()).split(" ")[0]);
  await row.locator("input").fill(String(systemQuantity - 1)); await page.getByRole("button", { name: "Post the differences" }).click(); await expect(page.getByText(/✓ 1/)).toBeVisible();
});
test("service catalog: edit a service and limit it to one branch", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/services"); await page.locator("tr", { hasText: "SRV-PERS" }).getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Delmas").check(); await page.getByRole("button", { name: "Save" }).click(); await expect(page.locator("tr", { hasText: "SRV-PERS" })).toContainText("Delmas");
  await page.locator("tr", { hasText: "SRV-PERS" }).getByRole("button", { name: "Edit" }).click(); await page.getByLabel("Delmas").uncheck(); await page.getByRole("button", { name: "Save" }).click();
});
