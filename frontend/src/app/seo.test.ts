import { afterEach, describe, expect, it, vi } from "vitest";
import { metadata as about } from "./about/page";
import { metadata as contact } from "./contact/page";
import { generateMetadata as homeMetadata } from "./page";
import { metadata as projects } from "./projects/page";
import { metadata as root } from "./layout";
import robots from "./robots";
import sitemap from "./sitemap";

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "" }),
  Geist_Mono: () => ({ variable: "" }),
}));

const SITE = "https://example.com";

function summary(id: string, date: string) {
  return {
    id,
    title: id,
    summary: "s",
    category: "Data Science",
    tags: [],
    date,
    featured: false,
    thumbnail: null,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sitemap", () => {
  it("lists static pages and every project with its date", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([summary("a", "2024-01-02"), summary("b c", "2023-05-06")])),
    );
    const entries = await sitemap();
    expect(entries.map((e) => e.url)).toEqual([
      `${SITE}/`,
      `${SITE}/projects`,
      `${SITE}/about`,
      `${SITE}/contact`,
      `${SITE}/projects/a`,
      `${SITE}/projects/b%20c`,
    ]);
    expect(entries[4].lastModified).toBe("2024-01-02");
  });

  it("still returns static pages when the API is down", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("down");
      }),
    );
    const entries = await sitemap();
    expect(entries).toHaveLength(4);
  });
});

describe("robots", () => {
  it("allows everything and points at the sitemap", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE);
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: `${SITE}/sitemap.xml`,
    });
  });
});

describe("page metadata", () => {
  it("gives every static page a unique title and description", async () => {
    const home = await homeMetadata();
    const homeTitle = (home.title as { absolute: string }).absolute;
    const pages = [
      { title: homeTitle, description: home.description },
      { title: about.title as string, description: about.description },
      { title: projects.title as string, description: projects.description },
      { title: contact.title as string, description: contact.description },
    ];
    for (const page of pages) {
      expect(page.title).toBeTruthy();
      expect(page.description).toBeTruthy();
    }
    expect(new Set(pages.map((p) => p.title)).size).toBe(pages.length);
    expect(new Set(pages.map((p) => p.description)).size).toBe(pages.length);
    expect(root.title).toMatchObject({ template: "%s | Portfolio" });
  });
});
