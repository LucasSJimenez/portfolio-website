import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotFound from "@/app/not-found";
import type { ProjectDetail } from "@/lib/types";

const { getProject, notFound } = vi.hoisted(() => ({
  getProject: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("@/lib/api", () => ({ getProject }));
vi.mock("next/navigation", () => ({ notFound }));

import ProjectDetailPage, { generateMetadata } from "./page";

const base: ProjectDetail = {
  id: "demo",
  title: "Demo Project",
  summary: "A short summary",
  category: "Machine Learning",
  tags: ["python", "pytorch"],
  date: "2024-03-05",
  featured: false,
  thumbnail: null,
  repo_url: null,
  demo_url: null,
  images: [],
  body: "## Heading\n\nSome text",
};

const props = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ProjectDetailPage", () => {
  it("renders all fields and omits absent links", async () => {
    getProject.mockResolvedValue({ status: "ok", data: base });
    render(await ProjectDetailPage(props("a1")));
    expect(screen.getByRole("heading", { level: 1, name: "Demo Project" })).toBeInTheDocument();
    expect(screen.getByText("March 5, 2024")).toBeInTheDocument();
    expect(screen.getByText("Machine Learning")).toBeInTheDocument();
    expect(screen.getByText("pytorch")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Heading" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Repository" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Live demo" })).toBeNull();
  });

  it("renders repository and demo links safely, and images with alt text", async () => {
    getProject.mockResolvedValue({
      status: "ok",
      data: {
        ...base,
        repo_url: "https://github.com/x/y",
        demo_url: "https://demo.example.com",
        images: [{ src: "/img/a.png", alt: "Architecture diagram" }],
      },
    });
    render(await ProjectDetailPage(props("a2")));
    const repo = screen.getByRole("link", { name: "Repository" });
    expect(repo).toHaveAttribute("href", "https://github.com/x/y");
    expect(repo).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Live demo" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.getAllByAltText("Architecture diagram")[0]).toHaveAttribute("src", "/img/a.png");
  });

  it("calls notFound for unknown ids", async () => {
    getProject.mockResolvedValue({ status: "not_found" });
    await expect(ProjectDetailPage(props("nope"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("throws on API errors so error.tsx renders", async () => {
    getProject.mockResolvedValue({ status: "error" });
    await expect(ProjectDetailPage(props("err"))).rejects.toThrow("Failed to load project");
  });
});

describe("generateMetadata", () => {
  it("builds title, description and Open Graph with the first image", async () => {
    getProject.mockResolvedValue({
      status: "ok",
      data: { ...base, images: [{ src: "/img/a.png", alt: "x" }] },
    });
    const meta = await generateMetadata(props("m1"));
    expect(meta.title).toBe("Demo Project");
    expect(meta.description).toBe("A short summary");
    expect(meta.openGraph).toMatchObject({
      title: "Demo Project",
      description: "A short summary",
      type: "article",
      images: [{ url: "/img/a.png" }],
    });
    expect(meta.metadataBase?.toString()).toBe("http://localhost:3000/");
  });

  it("prefers the thumbnail and omits images when none exist", async () => {
    getProject.mockResolvedValueOnce({
      status: "ok",
      data: { ...base, thumbnail: "/t.png", images: [{ src: "/i.png", alt: "x" }] },
    });
    const withThumb = await generateMetadata(props("m2"));
    expect(withThumb.openGraph).toMatchObject({ images: [{ url: "/t.png" }] });
    getProject.mockResolvedValueOnce({ status: "ok", data: base });
    const without = await generateMetadata(props("m3"));
    expect(without.openGraph).not.toHaveProperty("images");
  });

  it("returns a not-found title for unknown ids", async () => {
    getProject.mockResolvedValue({ status: "not_found" });
    expect((await generateMetadata(props("m4"))).title).toBe("Project not found");
  });
});

describe("NotFound page", () => {
  it("links to Projects", () => {
    render(<NotFound />);
    expect(screen.getByRole("link", { name: /back to projects/i })).toHaveAttribute(
      "href",
      "/projects",
    );
  });
});
