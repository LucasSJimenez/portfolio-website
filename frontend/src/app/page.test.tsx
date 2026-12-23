import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FeaturedProjects from "@/components/FeaturedProjects";
import type { ProjectSummary } from "@/lib/types";

vi.mock("@/lib/api", () => ({ getProjects: vi.fn() }));
vi.mock("@/lib/about", () => ({
  loadAbout: () => ({
    name: "Ada Lovelace",
    headline: "Data Scientist",
    intro: "I build models.",
    skills: [],
    links: [],
    bodyMarkdown: "",
  }),
}));

import { getProjects } from "@/lib/api";
import Home from "./page";

const project = (over: Partial<ProjectSummary>): ProjectSummary => ({
  id: "churn",
  title: "Churn Model",
  summary: "Predicts churn.",
  category: "Machine Learning",
  tags: ["python", "shap"],
  date: "2026-03-14",
  featured: true,
  thumbnail: "/churn.png",
  ...over,
});

beforeEach(() => vi.mocked(getProjects).mockReset());

describe("Home", () => {
  it("shows owner name, headline and intro", async () => {
    vi.mocked(getProjects).mockResolvedValue({ status: "error" });
    await act(async () => {
      render(<Home />);
    });
    expect(screen.getByRole("heading", { level: 1, name: "Ada Lovelace" })).toBeInTheDocument();
    expect(screen.getByText("Data Scientist")).toBeInTheDocument();
    expect(screen.getByText("I build models.")).toBeInTheDocument();
  });
});

describe("FeaturedProjects", () => {
  it("lists only featured projects linking to detail pages", async () => {
    vi.mocked(getProjects).mockResolvedValue({
      status: "ok",
      data: [project({}), project({ id: "other", title: "Other", featured: false })],
    });
    render(await FeaturedProjects());
    expect(screen.getByRole("link", { name: "Churn Model" })).toHaveAttribute(
      "href",
      "/projects/churn",
    );
    expect(screen.queryByText("Other")).not.toBeInTheDocument();
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("alt", expect.stringContaining("Churn Model"));
    expect(screen.getByText("Machine Learning")).toBeInTheDocument();
    expect(screen.getByText("shap")).toBeInTheDocument();
  });

  it("shows an unavailable message when the API fails", async () => {
    vi.mocked(getProjects).mockResolvedValue({ status: "error" });
    render(await FeaturedProjects());
    expect(screen.getByText("Projects are unavailable right now.")).toBeInTheDocument();
  });

  it("omits the thumbnail when none is set", async () => {
    vi.mocked(getProjects).mockResolvedValue({ status: "ok", data: [project({ thumbnail: null })] });
    render(await FeaturedProjects());
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
