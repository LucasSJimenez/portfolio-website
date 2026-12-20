import type { Metadata } from "next";
import { Suspense } from "react";
import FeaturedProjects from "@/components/FeaturedProjects";
import { loadAbout } from "@/lib/about";
import styles from "./home.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const about = loadAbout();
  return {
    title: { absolute: `${about.name} | Data Science, ML and AI Engineering Portfolio` },
    description: about.intro,
  };
}

export default function Home() {
  const about = loadAbout();
  return (
    <>
      <section className={styles.hero}>
        <h1>{about.name}</h1>
        <p className={styles.headline}>{about.headline}</p>
        <p>{about.intro}</p>
      </section>
      <section aria-labelledby="featured-heading">
        <h2 id="featured-heading">Featured projects</h2>
        <Suspense fallback={<p>Loading projects…</p>}>
          <FeaturedProjects />
        </Suspense>
      </section>
    </>
  );
}
