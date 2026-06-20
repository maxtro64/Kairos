import { expect, test } from "@playwright/test";

const mobileRoutes = ["/dashboard", "/focus", "/notes", "/revision", "/challenges"];

test.describe("mobile responsiveness", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const route of mobileRoutes) {
    test(`${route} does not horizontally overflow on mobile`, async ({ page }) => {
      await page.goto(route);

      const metrics = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 2);
    });
  }
});
