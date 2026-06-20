import { expect, test } from "@playwright/test";

const routes = [
  "/dashboard",
  "/goals",
  "/planning",
  "/focus",
  "/notes",
  "/revision",
  "/challenges",
  "/analytics",
  "/concepts",
  "/flashcards",
  "/journal",
  "/reports",
  "/notifications",
];

test.describe("core app routes", () => {
  for (const route of routes) {
    test(`${route} loads without a server error`, async ({ page }) => {
      const response = await page.goto(route);

      expect(response?.status()).toBeLessThan(500);
      await expect(page.locator("body")).not.toContainText("Application error");
    });
  }
});
