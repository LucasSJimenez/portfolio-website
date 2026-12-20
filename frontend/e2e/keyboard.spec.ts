import { expect, test } from "@playwright/test";
import { PAGES, visit } from "./pages";

const INTERACTIVE =
  "a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1'])";

// Requirement 9.4: every interactive element is reachable by keyboard and
// shows a visible focus indicator.
for (const path of PAGES) {
  test(`keyboard navigation with visible focus: ${path}`, async ({ page }) => {
    await visit(page, path);

    const count = await page.$$eval(
      INTERACTIVE,
      (els) => {
        const radioGroups = new Set<string>();
        return els.filter((el) => {
          const e = el as HTMLElement & { disabled?: boolean };
          if (e.disabled || e.tabIndex < 0 || e.getClientRects().length === 0) return false;
          // A native radio group is a single tab stop.
          if (e instanceof HTMLInputElement && e.type === "radio" && e.name) {
            if (radioGroups.has(e.name)) return false;
            radioGroups.add(e.name);
          }
          return true;
        }).length;
      },
    );
    expect(count).toBeGreaterThan(0);

    const unfocused: string[] = [];
    for (let i = 0; i < count; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const s = getComputedStyle(el);
        const outlined = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
        const shadow = s.boxShadow !== "none";
        const seen = el.dataset.e2eVisited === "1";
        el.dataset.e2eVisited = "1";
        const name = `${el.tagName} ${el.getAttribute("href") ?? el.textContent?.trim().slice(0, 30) ?? ""}`;
        return { name, seen, visible: outlined || shadow };
      });
      expect(info, `Tab press ${i + 1} left focus outside the page`).not.toBeNull();
      expect(info!.seen, `${info!.name} was focused twice before all elements were reached`).toBe(false);
      if (!info!.visible) unfocused.push(info!.name);
    }

    expect(unfocused, "elements without a visible focus indicator").toEqual([]);
    const visited = await page.$$eval("[data-e2e-visited='1']", (els) => els.length);
    expect(visited).toBe(count);
  });
}
