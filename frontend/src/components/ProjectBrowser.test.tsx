import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProjectBrowser from "./ProjectBrowser";
import { getProjects } from "@/lib/api";
import type { ProjectSummary } from "@/lib/types";

vi.mock("@/lib/api", () => ({ getProjects: vi.fn() }));
const mocked = vi.mocked(getProjects);

function project(over: Partial<ProjectSummary>): ProjectSummary {
  return {
    id: "p",
    title: "P",
    summary: "S",
    category: "Data Science",
    tags: [],
    date: "2024-01-01",
    featured: false,
    thumbnail: null,
    ...over,
  };
}

const PROJECTS = [
  project({ id: "a", title: "Alpha", category: "Data Science", tags: ["python", "sql"], thumbnail: "/a.png" }),
  project({ id: "b", title: "Beta", category: "Machine Learning", tags: ["python"] }),
  project({ id: "c", title: "Gamma", category: "AI Engineering", tags: ["llm"] }),
];

function titles() {
  return screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
}

beforeEach(() => {
  mocked.mockReset();
});

describe("ProjectBrowser", () => {
  it("shows loading, then the project list with details", async () => {
    mocked.mockResolvedValue({ status: "ok", data: PROJECTS });
    render(<ProjectBrowser />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(await screen.findByText("Alpha")).toBeTruthy();
    expect(titles()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(screen.getByRole("link", { name: "Alpha" }).getAttribute("href")).toBe("/projects/a");
    const img = screen.getByRole("img");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("alt")).toBeTruthy();
  });

  it("shows an error, retries, then succeeds", async () => {
    mocked.mockResolvedValueOnce({ status: "error" });
    mocked.mockResolvedValueOnce({ status: "ok", data: PROJECTS });
    render(<ProjectBrowser />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Alpha")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(mocked).toHaveBeenCalledTimes(2);
  });

  it("filters by category", async () => {
    mocked.mockResolvedValue({ status: "ok", data: PROJECTS });
    render(<ProjectBrowser />);
    await screen.findByText("Alpha");
    fireEvent.click(screen.getByRole("radio", { name: "Machine Learning" }));
    expect(titles()).toEqual(["Beta"]);
    fireEvent.click(screen.getByRole("radio", { name: "All" }));
    expect(titles()).toHaveLength(3);
  });

  it("filters by tags requiring every selected tag", async () => {
    mocked.mockResolvedValue({ status: "ok", data: PROJECTS });
    render(<ProjectBrowser />);
    await screen.findByText("Alpha");
    const python = screen.getByRole("button", { name: "python" });
    expect(python.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(python);
    expect(python.getAttribute("aria-pressed")).toBe("true");
    expect(titles()).toEqual(["Alpha", "Beta"]);
    fireEvent.click(screen.getByRole("button", { name: "sql" }));
    expect(titles()).toEqual(["Alpha"]);
  });

  it("shows an empty state and clears filters", async () => {
    mocked.mockResolvedValue({ status: "ok", data: PROJECTS });
    render(<ProjectBrowser />);
    await screen.findByText("Alpha");
    fireEvent.click(screen.getByRole("radio", { name: "AI Engineering" }));
    fireEvent.click(screen.getByRole("button", { name: "python" }));
    expect(screen.getByText(/no projects match/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(titles()).toHaveLength(3);
    expect(
      within(screen.getByRole("group", { name: "Tags" })).getByRole("button", { name: "python" }).getAttribute("aria-pressed"),
    ).toBe("false");
  });
});
