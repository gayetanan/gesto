import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";
test("language switcher translates navigation", async ({ page }) => {
  await login(page, USERS.admin);
  await page.getByLabel("Language").selectOption("fr"); await expect(page.getByRole("link", { name: "Tableau de bord" })).toBeVisible();
  await page.getByLabel("Langue").selectOption("ht"); await expect(page.getByRole("link", { name: "Depans" })).toBeVisible();
  await page.goto("/dashboard/inventory"); await expect(page.getByRole("heading", { name: "Envantè" })).toBeVisible();
});
