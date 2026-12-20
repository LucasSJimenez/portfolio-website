import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PAGES, THEMES, useTheme, visit } from "./pages";

// Requirements 9.4, 10.5: alt text and colour contrast, WCAG 2 A and AA.
for (const theme of THEMES) {
  for (const path of PAGES) {
    test(`axe WCAG 2 A/AA: ${path}, ${theme} theme`, async ({ page }) => {
      await useTheme(page, theme);
      await visit(page, path);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(
        results.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target.join(" ")),
        })),
      ).toEqual([]);
    });
  }
}
