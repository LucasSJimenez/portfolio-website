import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NavBar from "./NavBar";

function mockMatchMedia(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: dark && query.includes("dark"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("NavBar", () => {
  it("links to Home, Projects, About, and Contact", () => {
    mockMatchMedia(false);
    render(<NavBar />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    const hrefs = Array.from(nav.querySelectorAll("a")).map((a) => [
      a.textContent,
      a.getAttribute("href"),
    ]);
    expect(hrefs).toEqual([
      ["Home", "/"],
      ["Projects", "/projects"],
      ["About", "/about"],
      ["Contact", "/contact"],
    ]);
  });
});

describe("ThemeToggle", () => {
  it("defaults to dark when the OS prefers dark", () => {
    mockMatchMedia(true);
    render(<NavBar />);
    expect(
      screen.getByRole("button", { name: "Switch to light theme" }),
    ).toBeInTheDocument();
  });

  it("defaults to light when the OS prefers light", () => {
    mockMatchMedia(false);
    render(<NavBar />);
    expect(
      screen.getByRole("button", { name: "Switch to dark theme" }),
    ).toBeInTheDocument();
  });

  it("stored choice overrides the OS preference", () => {
    mockMatchMedia(true);
    window.localStorage.setItem("theme", "light");
    render(<NavBar />);
    expect(
      screen.getByRole("button", { name: "Switch to dark theme" }),
    ).toBeInTheDocument();
  });

  it("toggles the theme, sets data-theme, and persists the choice", () => {
    mockMatchMedia(false);
    render(<NavBar />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("theme")).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem("theme")).toBe("light");
  });
});
