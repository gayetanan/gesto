import { test, expect } from "@playwright/test";
import { login, USERS, PASSWORD } from "./helpers";
test("a new user registers, creates a business and lands on the dashboard with a setup checklist", async ({ page }) => {
  const email = `new${Date.now()}@example.test`;
  await page.context().addCookies([{ name: "locale", value: "en", url: "http://localhost:3000" }]);
  await page.goto("/register"); await page.getByPlaceholder("Full name").fill("New Owner"); await page.getByPlaceholder("Email").fill(email); await page.getByPlaceholder("Password (8+)").fill(PASSWORD); await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/onboarding$/); // signed in automatically after registration
  await page.getByPlaceholder("Business name").fill("Onboarding Test Co"); await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding\/setup/);
  await page.getByPlaceholder("Main branch name (default: Main)").fill("Port-au-Prince"); await page.getByRole("button", { name: "+ New branch" }).click(); await page.getByPlaceholder("Branch").last().fill("Cap-Haitien");
  await page.locator("input[type=number]").first().fill("131.5"); await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page).toHaveURL(/\/dashboard/); await expect(page.getByLabel("Branch")).toBeVisible(); await expect(page.getByText("Onboarding Test Co").first()).toBeVisible(); await expect(page.getByText("Getting started")).toBeVisible();
});
test("business and branch switchers are in the sidebar for the admin", async ({ page }) => { await login(page, USERS.admin); await expect(page.getByLabel("Business")).toBeVisible(); await expect(page.getByLabel("Branch")).toBeVisible(); });
test("a signed-in user without a business is sent to onboarding from any dashboard page", async ({ page }) => {
  const email = `nobiz${Date.now()}@example.test`;
  await page.context().addCookies([{ name: "locale", value: "en", url: "http://localhost:3000" }]);
  await page.goto("/register"); await page.getByPlaceholder("Full name").fill("No Biz"); await page.getByPlaceholder("Email").fill(email); await page.getByPlaceholder("Password (8+)").fill(PASSWORD); await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/onboarding$/); await page.goto("/dashboard/inventory"); await expect(page).toHaveURL(/\/onboarding$/);
});
