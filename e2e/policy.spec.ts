import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test("2FA policy can be changed by the admin", async ({ page }) => {
  await login(page, USERS.admin); await page.goto("/dashboard/members");
  const policySelect = page.locator("select").first(); await expect(policySelect).toBeVisible(); await policySelect.selectOption("off"); // keeps the seed usable for other tests
});
