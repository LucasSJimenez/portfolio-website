import type {
  Category,
  ContactMessage,
  ContactResult,
  ProjectDetail,
  ProjectResult,
  ProjectsResult,
  ProjectSummary,
} from "./types";

const DEFAULT_BASE_URL = "http://localhost:8000";

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function detailOf(body: unknown): string {
  return isRecord(body) && typeof body.detail === "string" ? body.detail : "Invalid request";
}

export interface GetProjectsOptions {
  category?: Category;
  tags?: string[];
  init?: RequestInit;
}

export async function getProjects(options: GetProjectsOptions = {}): Promise<ProjectsResult> {
  const params = new URLSearchParams();
  if (options.category) params.set("category", options.category);
  for (const tag of options.tags ?? []) params.append("tag", tag);
  const query = params.toString();
  const url = `${getApiBaseUrl()}/api/projects${query ? `?${query}` : ""}`;
  try {
    const response = await fetch(url, options.init);
    if (response.status === 200) {
      const body = await readJson(response);
      if (!Array.isArray(body)) return { status: "error" };
      return { status: "ok", data: body as ProjectSummary[] };
    }
    if (response.status === 422) {
      return { status: "invalid", detail: detailOf(await readJson(response)) };
    }
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}

export async function getProject(id: string, init?: RequestInit): Promise<ProjectResult> {
  const url = `${getApiBaseUrl()}/api/projects/${encodeURIComponent(id)}`;
  try {
    const response = await fetch(url, init);
    if (response.status === 404) return { status: "not_found" };
    if (response.status === 200) {
      const body = await readJson(response);
      if (!isRecord(body)) return { status: "error" };
      return { status: "ok", data: body as unknown as ProjectDetail };
    }
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}

export async function sendContact(message: ContactMessage): Promise<ContactResult> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });
    switch (response.status) {
      case 202:
        return { status: "sent" };
      case 422: {
        const body = await readJson(response);
        const raw = isRecord(body) && isRecord(body.errors) ? body.errors : {};
        const errors: Partial<Record<string, string>> = {};
        for (const [field, text] of Object.entries(raw)) {
          if (typeof text === "string") errors[field] = text;
        }
        return { status: "validation_error", errors };
      }
      case 429: {
        const header = response.headers.get("Retry-After");
        const seconds = header !== null && /^\d+$/.test(header.trim()) ? Number(header) : null;
        return { status: "rate_limited", retryAfterSeconds: seconds };
      }
      case 502:
        return { status: "delivery_failed" };
      default:
        return { status: "error" };
    }
  } catch {
    return { status: "error" };
  }
}
