import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Markdown } from "@/components/Markdown";
import { getProject } from "@/lib/api";
import type { ProjectResult } from "@/lib/types";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

const DEFAULT_SITE_URL = "http://localhost:3000";

const loadProject = cache(
  (id: string): Promise<ProjectResult> => getProject(id, { next: { revalidate: 300 } } as RequestInit),
);

function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await loadProject(id);
  if (result.status === "not_found") return { title: "Project not found" };
  if (result.status !== "ok") return { title: "Project" };

  const project = result.data;
  const image = project.thumbnail ?? project.images[0]?.src ?? null;
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL),
    title: project.title,
    description: project.summary,
    openGraph: {
      title: project.title,
      description: project.summary,
      type: "article",
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params;
  const result = await loadProject(id);
  if (result.status === "not_found") notFound();
  if (result.status !== "ok") throw new Error("Failed to load project");

  const project = result.data;
  return (
    <article className={`container ${styles.article}`}>
      <header>
        <h1>{project.title}</h1>
        <p className={styles.meta}>
          <time dateTime={project.date}>{formatDate(project.date)}</time>
          <span aria-hidden="true"> Â&middot; </span>
          <span>{project.category}</span>
        </p>
        {project.tags.length > 0 && (
          <ul className={styles.tags} aria-label="Tags">
            {project.tags.map((tag) => (
              <li key={tag} className={styles.tag}>
                {tag}
              </li>
            ))}
          </ul>
        )}
        {(project.repo_url || project.demo_url) && (
          <p className={styles.links}>
            {project.repo_url && (
              <a href={project.repo_url} target="_blank" rel="noopener noreferrer">
                Repository
              </a>
            )}
            {project.demo_url && (
              <a href={project.demo_url} target="_blank" rel="noopener noreferrer">
                Live demo
              </a>
            )}
          </p>
        )}
      </header>
      <section className={styles.body}>
        <Markdown>{project.body}</Markdown>
      </section>
      {project.images.length > 0 && (
        <section aria-label="Project images" className={styles.images}>
          {project.images.map((image) => (
            <figure key={image.src} className={styles.figure}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.src} alt={image.alt} loading="lazy" />
              <figcaption>{image.alt}</figcaption>
            </figure>
          ))}
        </section>
      )}
      <p>
        <Link href="/projects">â† Back to Projects</Link>
      </p>
    </article>
  );
}
