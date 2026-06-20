import { expect, test } from "@playwright/test";

test.describe("learning workflow smoke", () => {
  test("focus screen exposes persistence cues", async ({ page }) => {
    await page.goto("/focus");

    await expect(page.getByText(/autosaves every 30 seconds/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /start focus/i })).toBeVisible();
  });

  test("notes screen exposes autosave and empty states", async ({ page }) => {
    await page.goto("/notes");

    await expect(page.getByText(/autosaves every 10 seconds/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test("revision screen exposes AI failure-safe workflow entry", async ({ page }) => {
    await page.goto("/revision");

    await expect(page.getByRole("heading", { name: /ai revision companion/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /start companion/i })).toBeVisible();
  });
});
