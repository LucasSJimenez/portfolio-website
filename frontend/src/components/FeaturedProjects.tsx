import { getProjects } from "@/lib/api";
import styles from "./FeaturedProjects.module.css";
import ProjectCard from "./ProjectCard";

export default async function FeaturedProjects() {
  const result = await getProjects({ init: { next: { revalidate: 300 } } });
  if (result.status !== "ok") {
    return <p role="status">Projects are unavailable right now.</p>;
  }
  const featured = result.data.filter((p) => p.featured);
  if (featured.length === 0) return <p>No featured projects yet.</p>;
  return (
    <ul className={styles.grid}>
      {featured.map((project) => (
        <li key={project.id}>
          <ProjectCard project={project} />
        </li>
      ))}
    </ul>
  );
}
