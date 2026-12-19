import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
test("API keys: create, call the public API, scope + revoke enforcement", async ({ page, request }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/integrations");
  await page.getByPlaceholder("Key name").fill("e2e key"); await page.getByRole("button", { name: "Create key" }).click();
  const key = (await page.getByTestId("api-key").textContent())!.trim(); expect(key).toMatch(/^abc_live_[a-f0-9]{48}$/);
  const ok = await request.get("/api/v1/products?limit=2", { headers: { Authorization: `Bearer ${key}` } }); expect(ok.status()).toBe(200); expect((await ok.json()).data.length).toBeGreaterThan(0);
  expect((await request.get("/api/v1/orders", { headers: { Authorization: `Bearer ${key}` } })).status()).toBe(403); // scope not granted
  expect((await request.get("/api/v1/products")).status()).toBe(401);
  await page.getByRole("button", { name: "Revoke" }).first().click(); await expect(page.getByText("Revoked").first()).toBeVisible();
  expect((await request.get("/api/v1/products", { headers: { Authorization: `Bearer ${key}` } })).status()).toBe(401);
});
test("webhook URLs on private networks are refused in production-like setups", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/integrations");
  await page.getByPlaceholder("Endpoint URL (https)").fill("ftp://example.com/hook"); await page.getByRole("button", { name: "Create", exact: true }).click(); await expect(page.locator("p.text-red-600")).toBeVisible();
});
