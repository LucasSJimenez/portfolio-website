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

/**
 * Absolute or same-origin URL for a backend path such as `/api/projects`.
 *
 * - Server code on Vercel: `BACKEND_URL`, the private service binding. It is only
 *   available at runtime, never during the build.
 * - Otherwise `NEXT_PUBLIC_API_BASE_URL` when set (local development, CI, e2e).
 * - Browser with nothing set: a relative URL, because Vercel routes `/api/*` to the
 *   backend service on the same origin.
 * - Server with nothing set: the local development backend.
 */
export function apiUrl(path: string): string {
  const relative = path.replace(/^\/+/, "");
  const isServer = typeof window === "undefined";
  const binding = isServer ? process.env.BACKEND_URL : undefined;
  if (binding) {
    return new URL(relative, binding.replace(/\/*$/, "/")).toString();
  }
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured) {
    return `${configured.replace(/\/+$/, "")}/${relative}`;
  }
  return isServer ? `${DEFAULT_BASE_URL}/${relative}` : `/${relative}`;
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
  const url = apiUrl(`/api/projects${query ? `?${query}` : ""}`);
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
  const url = apiUrl(`/api/projects/${encodeURIComponent(id)}`);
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
    const response = await fetch(apiUrl("/api/contact"), {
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
