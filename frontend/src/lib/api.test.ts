import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiUrl, getProject, getProjects, sendContact } from "./api";

const fetchMock = vi.fn();

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

const msg = { name: "A", email: "a@b.co", message: "hi" };

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.test/");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("apiUrl", () => {
  it("uses NEXT_PUBLIC_API_BASE_URL when it is set", () => {
    expect(apiUrl("/api/projects")).toBe("https://api.test/api/projects");
  });

  it("is same-origin in the browser when nothing is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    expect(apiUrl("/api/projects?tag=a")).toBe("/api/projects?tag=a");
  });

  it("falls back to the local backend on the server when nothing is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    vi.stubGlobal("window", undefined);
    expect(apiUrl("/api/projects")).toBe("http://localhost:8000/api/projects");
  });

  it("prefers the BACKEND_URL service binding on the server", () => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("BACKEND_URL", "https://internal.test");
    expect(apiUrl("/api/projects/a")).toBe("https://internal.test/api/projects/a");
    vi.stubEnv("BACKEND_URL", "https://internal.test/base/");
    expect(apiUrl("/api/projects?tag=x")).toBe("https://internal.test/base/api/projects?tag=x");
  });

  it("ignores BACKEND_URL in the browser", () => {
    vi.stubEnv("BACKEND_URL", "https://internal.test");
    expect(apiUrl("/api/contact")).toBe("https://api.test/api/contact");
  });
});

describe("getProjects", () => {
  it("builds the query string and returns the list", async () => {
    fetchMock.mockResolvedValue(json(200, [{ id: "a" }]));
    const result = await getProjects({ category: "Machine Learning", tags: ["python", "shap"] });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://api.test/api/projects?category=Machine+Learning&tag=python&tag=shap",
    );
    expect(result).toEqual({ status: "ok", data: [{ id: "a" }] });
  });

  it("omits the query when no filters are given", async () => {
    fetchMock.mockResolvedValue(json(200, []));
    await getProjects();
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.test/api/projects");
  });

  it("maps 422 to invalid and 500 or network failure to error", async () => {
    fetchMock.mockResolvedValueOnce(json(422, { detail: "bad category" }));
    expect(await getProjects()).toEqual({ status: "invalid", detail: "bad category" });
    fetchMock.mockResolvedValueOnce(json(500, { detail: "Internal error" }));
    expect(await getProjects()).toEqual({ status: "error" });
    fetchMock.mockRejectedValueOnce(new TypeError("network"));
    expect(await getProjects()).toEqual({ status: "error" });
  });
});

describe("getProject", () => {
  it("returns the project", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "a", body: "x" }));
    expect(await getProject("a")).toEqual({ status: "ok", data: { id: "a", body: "x" } });
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.test/api/projects/a");
  });

  it("maps 404 to not_found", async () => {
    fetchMock.mockResolvedValue(json(404, { detail: "Project not found" }));
    expect(await getProject("zzz")).toEqual({ status: "not_found" });
  });

  it("maps other failures to error", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    expect(await getProject("a")).toEqual({ status: "error" });
  });
});

describe("sendContact", () => {
  it("posts JSON and maps 202 to sent", async () => {
    fetchMock.mockResolvedValue(json(202, { status: "sent" }));
    expect(await sendContact(msg)).toEqual({ status: "sent" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.test/api/contact");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual(msg);
  });

  it("maps 422 to field errors", async () => {
    fetchMock.mockResolvedValue(json(422, { errors: { email: "Invalid email" } }));
    expect(await sendContact(msg)).toEqual({
      status: "validation_error",
      errors: { email: "Invalid email" },
    });
  });

  it("maps 429 with Retry-After", async () => {
    fetchMock.mockResolvedValue(json(429, {}, { "Retry-After": "120" }));
    expect(await sendContact(msg)).toEqual({ status: "rate_limited", retryAfterSeconds: 120 });
  });

  it("maps 429 without Retry-After", async () => {
    fetchMock.mockResolvedValue(json(429, {}));
    expect(await sendContact(msg)).toEqual({ status: "rate_limited", retryAfterSeconds: null });
  });

  it("maps 502 to delivery_failed", async () => {
    fetchMock.mockResolvedValue(json(502, { detail: "Delivery failed" }));
    expect(await sendContact(msg)).toEqual({ status: "delivery_failed" });
  });

  it("maps network failure and unexpected status to error", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("network"));
    expect(await sendContact(msg)).toEqual({ status: "error" });
    fetchMock.mockResolvedValueOnce(json(500, {}));
    expect(await sendContact(msg)).toEqual({ status: "error" });
  });
});
