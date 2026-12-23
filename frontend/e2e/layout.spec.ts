import { expect, test } from "@playwright/test";
import { PAGES, THEMES, useTheme, visit } from "./pages";

const WIDTHS = [320, 768, 1920];

// Requirements 9.1, 9.2, 9.3
for (const theme of THEMES) {
  for (const width of WIDTHS) {
    for (const path of PAGES) {
      test(`no horizontal scroll: ${path} at ${width}px, ${theme} theme`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await useTheme(page, theme);
        await visit(page, path);
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      });
    }
  }
}
