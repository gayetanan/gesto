import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test.describe.configure({ mode: "serial" });
test("Letter invoice page renders and the PDF downloads", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/customers"); await page.getByRole("button", { name: "History" }).first().click();
  const href = await page.getByRole("link", { name: /^ORD-/ }).first().getAttribute("href"); const id = href!.split("/").pop()!;
  await page.goto(`/dashboard/sales/invoice/${id}`); await expect(page.getByText(/INV-\d+/).first()).toBeVisible(); await expect(page.getByText("Bill to")).toBeVisible();
  const response = await page.request.get(`/api/documents/invoice/${id}`); expect(response.status()).toBe(200); expect(response.headers()["content-type"]).toContain("application/pdf"); expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});
test("PDF is refused without a session", async ({ request }) => { expect((await request.get("/api/documents/invoice/anything")).status()).toBe(403); });
test("printing preferences: a cashier chooses the Letter invoice after each sale", async ({ page }) => {
  await login(page, USERS.cashier); await page.goto("/dashboard/print-settings");
  await page.locator("select").first().selectOption("INVOICE"); await page.getByRole("button", { name: "Save" }).first().click(); await expect(page.getByText("Saved ✓")).toBeVisible();
  await page.goto("/dashboard/pos"); await page.getByRole("button", { name: /Goblè vè/ }).click(); await page.getByRole("button", { name: "Pay in full" }).click(); await page.getByRole("button", { name: "Complete sale" }).click();
  await expect(page).toHaveURL(/\/dashboard\/sales\/invoice\//);
  await page.goto("/dashboard/print-settings"); await page.getByRole("button", { name: "Use the business defaults" }).click(); await expect(page.getByText("Saved ✓")).toBeVisible();
});
test("emailing without Resend configured is logged and explained", async ({ page }) => {
  test.skip(!!process.env.RESEND_API_KEY, "real email configured");
  await login(page, USERS.admin); await page.goto("/dashboard/customers"); await page.getByRole("button", { name: "History" }).first().click();
  await page.getByRole("link", { name: /^ORD-/ }).first().click(); await page.goto(page.url().replace("/pos/receipt/", "/sales/invoice/"));
  await page.getByRole("button", { name: "Email", exact: true }).click(); await page.getByPlaceholder("Email").fill("client@example.test"); await page.getByRole("button", { name: /^Send/ }).click();
  await expect(page.getByText(/Email is not configured/)).toBeVisible();
});
