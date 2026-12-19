import { expect, type Page } from "@playwright/test";
export const PASSWORD = "Demo@12345"; // seed password (development only)
export const USERS = { admin: "admin@xyz.test", accounting: "accounting@xyz.test", purchasing: "purchasing@xyz.test", cashier: "cashier1@xyz.test", service: "service1@xyz.test", manager: "manager.delmas@xyz.test" };
/** Forces English UI so text assertions are stable, then signs in. */
export async function login(page: Page, email: string) {
  await page.context().addCookies([{ name: "locale", value: "en", url: "http://localhost:3000" }]);
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}
