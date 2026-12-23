import type { Page } from "@playwright/test";

export const PAGES = [
  "/",
  "/projects",
  "/projects/sample-machine-learning",
  "/about",
  "/contact",
];

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** Stores the theme choice before any page script runs. */
export async function useTheme(page: Page, theme: Theme) {
  await page.addInitScript((t) => window.localStorage.setItem("theme", t), theme);
}

/** Navigates and waits until client-loaded content has settled. */
export async function visit(page: Page, path: string) {
  await page.goto(path);
  if (path === "/projects") {
    await page.waitForSelector("a[href^='/projects/']");
  }
  await page.waitForLoadState("networkidle");
}
