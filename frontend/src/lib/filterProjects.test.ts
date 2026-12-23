import { describe, expect, it } from "vitest";
import { filterProjects } from "./filterProjects";
import type { ProjectSummary } from "./types";

const make = (id: string, category: ProjectSummary["category"], tags: string[]): ProjectSummary => ({
  id,
  title: id,
  summary: "",
  category,
  tags,
  date: "2024-01-01",
  featured: false,
  thumbnail: null,
});

const a = make("a", "Data Science", ["python", "shap"]);
const b = make("b", "Machine Learning", ["python"]);
const c = make("c", "Data Science", ["sql"]);
const all = [a, b, c];

describe("filterProjects", () => {
  it("returns all projects with no filters", () => {
    expect(filterProjects(all)).toEqual(all);
    expect(filterProjects(all, null, [])).toEqual(all);
  });

  it("filters by exact category", () => {
    expect(filterProjects(all, "Data Science")).toEqual([a, c]);
  });

  it("requires every requested tag", () => {
    expect(filterProjects(all, null, ["python"])).toEqual([a, b]);
    expect(filterProjects(all, null, ["python", "shap"])).toEqual([a]);
    expect(filterProjects(all, null, ["python", "sql"])).toEqual([]);
  });

  it("requires both category and tags when both supplied", () => {
    expect(filterProjects(all, "Machine Learning", ["python"])).toEqual([b]);
    expect(filterProjects(all, "Data Science", ["sql", "python"])).toEqual([]);
  });

  it("does not mutate input", () => {
    const input = [...all];
    filterProjects(input, "Data Science", ["python"]);
    expect(input).toEqual(all);
  });
});
