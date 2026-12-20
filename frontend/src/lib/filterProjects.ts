import type { Category, ProjectSummary } from "./types";

/**
 * Filter projects with the same rules as the backend: exact category match
 * (when supplied) and the project must carry every requested tag.
 * Preserves input order and does not mutate the input.
 */
export function filterProjects<T extends Pick<ProjectSummary, "category" | "tags">>(
  projects: readonly T[],
  category?: Category | null,
  tags: readonly string[] = [],
): T[] {
  return projects.filter(
    (p) =>
      (category == null || p.category === category) &&
      tags.every((t) => p.tags.includes(t)),
  );
}
