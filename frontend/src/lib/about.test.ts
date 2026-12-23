import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadAbout } from "./about";

let dir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "about-"));
  process.env.CONTENT_DIR = dir;
});

afterEach(() => {
  delete process.env.CONTENT_DIR;
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("loadAbout", () => {
  it("parses front matter and body", () => {
    fs.writeFileSync(
      path.join(dir, "about.md"),
      `---
name: Ada
headline: Data Scientist
intro: Hello there.
skills: [Python, SQL]
links:
  - { label: GitHub, url: "https://github.com/ada" }
resume: /resume.pdf
---
## Bio
Text.
`,
    );
    expect(loadAbout()).toEqual({
      name: "Ada",
      headline: "Data Scientist",
      intro: "Hello there.",
      skills: ["Python", "SQL"],
      links: [{ label: "GitHub", url: "https://github.com/ada" }],
      resume: "/resume.pdf",
      bodyMarkdown: "## Bio\nText.",
    });
  });

  it("omits resume and defaults lists when absent", () => {
    fs.writeFileSync(path.join(dir, "about.md"), "---\nname: A\nheadline: B\nintro: C\n---\n");
    const about = loadAbout();
    expect(about.resume).toBeUndefined();
    expect(about.skills).toEqual([]);
    expect(about.links).toEqual([]);
  });

  it("throws naming a missing required field", () => {
    fs.writeFileSync(path.join(dir, "about.md"), "---\nname: A\nheadline: B\n---\n");
    expect(() => loadAbout()).toThrow(/intro/);
  });
});
