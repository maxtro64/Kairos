import { expect, test } from "@playwright/test";

test.describe("auth screens", () => {
  test("login page renders required fields", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
    await expect(page.getByPlaceholder("Email address")).toBeVisible();
    await expect(page.getByPlaceholder("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("signup page renders required fields", async ({ page }) => {
    await page.goto("/signup");

    await expect(page.getByRole("heading", { name: /start your mastery loop/i })).toBeVisible();
    await expect(page.getByPlaceholder("Full name")).toBeVisible();
    await expect(page.getByPlaceholder("Email address")).toBeVisible();
    await expect(page.getByPlaceholder("Password")).toBeVisible();
  });
});
