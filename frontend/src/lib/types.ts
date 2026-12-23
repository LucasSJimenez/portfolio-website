export const CATEGORIES = ["Data Science", "Machine Learning", "AI Engineering"] as const;

export type Category = (typeof CATEGORIES)[number];

export interface ProjectImage {
  src: string;
  alt: string;
}

export interface ProjectSummary {
  id: string;
  title: string;
  summary: string;
  category: Category;
  tags: string[];
  /** ISO date, YYYY-MM-DD */
  date: string;
  featured: boolean;
  thumbnail: string | null;
}

export interface ProjectDetail extends ProjectSummary {
  repo_url: string | null;
  demo_url: string | null;
  images: ProjectImage[];
  /** Markdown write-up */
  body: string;
}

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

export type ContactField = keyof ContactMessage;

export type ProjectsResult =
  | { status: "ok"; data: ProjectSummary[] }
  | { status: "invalid"; detail: string }
  | { status: "error" };

export type ProjectResult =
  | { status: "ok"; data: ProjectDetail }
  | { status: "not_found" }
  | { status: "error" };

export type ContactResult =
  | { status: "sent" }
  | { status: "validation_error"; errors: Partial<Record<string, string>> }
  | { status: "rate_limited"; retryAfterSeconds: number | null }
  | { status: "delivery_failed" }
  | { status: "error" };
