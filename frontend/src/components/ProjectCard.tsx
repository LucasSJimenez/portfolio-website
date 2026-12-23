import Link from "next/link";
import type { ProjectSummary } from "@/lib/types";
import styles from "./ProjectCard.module.css";

export default function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <article className={styles.card}>
      {project.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.thumb}
          src={project.thumbnail}
          alt={`Thumbnail for ${project.title}`}
          loading="lazy"
        />
      ) : null}
      <div className={styles.body}>
        <p className={styles.category}>{project.category}</p>
        <h3 className={styles.title}>
          <Link href={`/projects/${project.id}`}>{project.title}</Link>
        </h3>
        <p>{project.summary}</p>
        {project.tags.length > 0 ? (
          <ul className={styles.tags} aria-label="Tags">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
