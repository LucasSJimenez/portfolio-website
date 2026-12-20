import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AboutPage, { metadata } from "./page";

const ABOUT = `---
name: Ada Lovelace
headline: Data Scientist
intro: I build models.
skills:
  - Python
  - SQL
links:
  - { label: GitHub, url: "https://github.com/ada" }
  - { label: Email, url: "/contact" }
---
## Biography
**Hello** world.
`;

let dir: string;
const original = process.env.CONTENT_DIR;

function setup(opts: { resumeFile?: boolean; frontMatterResume?: string } = {}) {
  const about = opts.frontMatterResume
    ? ABOUT.replace("skills:", `resume: ${opts.frontMatterResume}\nskills:`)
    : ABOUT;
  fs.writeFileSync(path.join(dir, "about.md"), about);
  if (opts.resumeFile) fs.writeFileSync(path.join(dir, "resume.pdf"), "%PDF-1.4");
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "about-"));
  process.env.CONTENT_DIR = dir;
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
  if (original === undefined) delete process.env.CONTENT_DIR;
  else process.env.CONTENT_DIR = original;
});

describe("AboutPage", () => {
  it("has unique metadata", () => {
    expect(metadata.title).toBe("About | Portfolio");
    expect(metadata.description).toBeTruthy();
  });

  it("renders bio, skills and links without a resume link", () => {
    setup();
    render(<AboutPage />);
    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("Python")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toContain("SQL");
    const gh = screen.getByRole("link", { name: "GitHub" });
    expect(gh).toHaveAttribute("href", "https://github.com/ada");
    expect(gh).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Email" })).not.toHaveAttribute("rel");
    expect(screen.queryByRole("link", { name: /resume/i })).not.toBeInTheDocument();
  });

  it("links /resume.pdf when content/resume.pdf exists", () => {
    setup({ resumeFile: true });
    render(<AboutPage />);
    expect(screen.getByRole("link", { name: /download resume/i })).toHaveAttribute(
      "href",
      "/resume.pdf",
    );
  });

  it("uses the resume front matter field when set", () => {
    setup({ frontMatterResume: "/cv.pdf" });
    render(<AboutPage />);
    expect(screen.getByRole("link", { name: /download resume/i })).toHaveAttribute(
      "href",
      "/cv.pdf",
    );
  });
});
