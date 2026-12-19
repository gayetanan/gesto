import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test("attachments accept a real PDF and refuse a disguised file", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/purchasing"); await page.getByRole("link", { name: /^PO-/ }).first().click();
  const input = page.locator("input[type=file]").first();
  await input.setInputFiles({ name: "invoice.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") });
  await expect(page.getByRole("link", { name: "invoice.pdf" })).toBeVisible();
  await input.setInputFiles({ name: "evil.pdf", mimeType: "application/pdf", buffer: Buffer.from("<script>alert(1)</script>") });
  await expect(page.getByText("Only PDF, PNG, JPG or WEBP files are allowed")).toBeVisible();
});
