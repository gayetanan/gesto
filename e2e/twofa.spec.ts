import { test, expect } from "@playwright/test";
import { login, USERS, PASSWORD } from "./helpers";
import { base32Decode, totp } from "../src/lib/totp";
test.describe.configure({ mode: "serial" });
test("enable 2FA, sign in with a code, then disable it again", async ({ page }) => {
  await login(page, USERS.service); await page.goto("/dashboard/profile");
  await page.getByRole("button", { name: "Enable 2FA" }).click();
  const secret = (await page.getByTestId("totp-secret").textContent())!.trim();
  await page.getByPlaceholder("Authentication code").fill(totp(base32Decode(secret))); await page.getByRole("button", { name: "Confirm and enable" }).click();
  await expect(page.getByTestId("recovery-codes")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByPlaceholder("Email").fill(USERS.service); await page.getByPlaceholder("Password").fill(PASSWORD); await page.getByRole("button", { name: "Continue" }).click();
  await page.getByPlaceholder("Authentication or recovery code").fill("000000"); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page.getByText("Invalid email or password")).toBeVisible();
  await page.getByPlaceholder("Authentication or recovery code").fill(totp(base32Decode(secret))); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/dashboard/profile"); await page.getByPlaceholder("Current password").last().fill(PASSWORD); await page.getByPlaceholder("Authentication or recovery code").fill(totp(base32Decode(secret))); await page.getByRole("button", { name: "Disable 2FA" }).click();
  await expect(page.getByText("Disabled")).toBeVisible();
});
