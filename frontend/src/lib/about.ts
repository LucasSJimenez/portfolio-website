import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

// Server-only: reads the filesystem. Import from server components and build-time code only.

export interface AboutLink {
  label: string;
  url: string;
}

export interface About {
  name: string;
  headline: string;
  intro: string;
  skills: string[];
  links: AboutLink[];
  resume?: string;
  bodyMarkdown: string;
}

export function getContentDir(): string {
  return process.env.CONTENT_DIR || path.resolve(process.cwd(), "..", "content");
}

function requireString(data: Record<string, unknown>, field: string): string {
  const value = data[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`content/about.md: required field "${field}" is missing or empty`);
  }
  return value.trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseAbout(source: string): About {
  const { data, content } = matter(source);
  const skills = Array.isArray(data.skills)
    ? data.skills.filter((s): s is string => typeof s === "string")
    : [];
  const links: AboutLink[] = Array.isArray(data.links)
    ? data.links
        .filter(isRecord)
        .filter((l) => typeof l.label === "string" && typeof l.url === "string")
        .map((l) => ({ label: l.label as string, url: l.url as string }))
    : [];
  const about: About = {
    name: requireString(data, "name"),
    headline: requireString(data, "headline"),
    intro: requireString(data, "intro"),
    skills,
    links,
    bodyMarkdown: content.trim(),
  };
  if (typeof data.resume === "string" && data.resume.trim() !== "") {
    about.resume = data.resume.trim();
  }
  return about;
}

export function loadAbout(): About {
  const file = path.join(getContentDir(), "about.md");
  return parseAbout(fs.readFileSync(file, "utf8"));
}
