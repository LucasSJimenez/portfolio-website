import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "./Markdown";

describe("Markdown", () => {
  it("renders headings and lists", () => {
    const { container } = render(<Markdown>{"# Title\n\n- a\n- b\n"}</Markdown>);
    expect(container.querySelector("h1")?.textContent).toBe("Title");
    expect(container.querySelectorAll("ul > li")).toHaveLength(2);
  });

  it("renders highlighted code blocks", () => {
    const { container } = render(
      <Markdown>{"```js\nconst x = 1;\n```"}</Markdown>,
    );
    const code = container.querySelector("pre > code");
    expect(code?.textContent).toContain("const x = 1;");
    expect(code?.className).toContain("language-js");
    expect(container.querySelector("code .hljs-keyword")).not.toBeNull();
  });

  it("renders images with alt text and lazy loading", () => {
    const { container } = render(<Markdown>{"![A cat](/cat.png)"}</Markdown>);
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("A cat");
    expect(img?.getAttribute("loading")).toBe("lazy");
  });

  it("removes script tags, event handlers and javascript: URLs", () => {
    const { container } = render(
      <Markdown>
        {'<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">\n\n[x](javascript:alert(1))'}
      </Markdown>,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toMatch(/onerror/i);
    expect(container.innerHTML).not.toMatch(/javascript:/i);
  });
});
