"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getProjects } from "@/lib/api";
import { filterProjects } from "@/lib/filterProjects";
import { CATEGORIES, type Category, type ProjectSummary } from "@/lib/types";
import styles from "./ProjectBrowser.module.css";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; projects: ProjectSummary[] };

export default function ProjectBrowser() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [category, setCategory] = useState<Category | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const load = useCallback(async () => {
    setState({ status: "loading" });
    const result = await getProjects();
    setState(
      result.status === "ok"
        ? { status: "ok", projects: result.data }
        : { status: "error" },
    );
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const projects = useMemo(
    () => (state.status === "ok" ? state.projects : []),
    [state],
  );
  const allTags = useMemo(
    () => Array.from(new Set(projects.flatMap((p) => p.tags))).sort(),
    [projects],
  );
  const visible = useMemo(
    () => filterProjects(projects, category, selectedTags),
    [projects, category, selectedTags],
  );

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  function clearFilters() {
    setCategory(null);
    setSelectedTags([]);
  }

  if (state.status === "loading") {
    return (
      <p role="status" className={styles.message}>
        Loading projects…
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <div role="alert" className={styles.message}>
        <p>Projects could not be loaded. Please try again.</p>
        <button type="button" className={styles.button} onClick={() => void load()}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.filters}>
        <fieldset className={styles.group}>
          <legend>Category</legend>
          <label className={styles.radio}>
            <input
              type="radio"
              name="category"
              checked={category === null}
              onChange={() => setCategory(null)}
            />
            All
          </label>
          {CATEGORIES.map((c) => (
            <label key={c} className={styles.radio}>
              <input
                type="radio"
                name="category"
                checked={category === c}
                onChange={() => setCategory(c)}
              />
              {c}
            </label>
          ))}
        </fieldset>
        {allTags.length > 0 && (
          <fieldset className={styles.group}>
            <legend>Tags</legend>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={styles.tagButton}
                aria-pressed={selectedTags.includes(tag)}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </fieldset>
        )}
      </div>

      {visible.length === 0 ? (
        <div className={styles.message}>
          <p>No projects match the selected filters.</p>
          <button type="button" className={styles.button} onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <ul className={styles.list}>
          {visible.map((p) => (
            <li key={p.id} className={styles.item}>
              {p.thumbnail && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.thumbnail}
                  alt={`Thumbnail for ${p.title}`}
                  loading="lazy"
                  className={styles.thumb}
                />
              )}
              <h2 className={styles.title}>
                <Link href={`/projects/${encodeURIComponent(p.id)}`}>{p.title}</Link>
              </h2>
              <p className={styles.category}>{p.category}</p>
              <p>{p.summary}</p>
              <ul className={styles.tags} aria-label="Tags">
                {p.tags.map((t) => (
                  <li key={t} className={styles.tag}>
                    {t}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
