import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Markdown from "@/components/Markdown";
import { getContentDir, loadAbout } from "@/lib/about";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About | Portfolio",
  description: "Background, skills and professional links of the portfolio owner.",
};

function isExternal(url: string): boolean {
  return /^(https?:)?\/\//i.test(url);
}

/** Front matter `resume` wins; otherwise link /resume.pdf when content/resume.pdf exists. */
function resumeHref(resume: string | undefined): string | null {
  if (resume) return resume;
  return fs.existsSync(path.join(getContentDir(), "resume.pdf")) ? "/resume.pdf" : null;
}

export default function AboutPage() {
  const about = loadAbout();
  const resume = resumeHref(about.resume);

  return (
    <>
      <h1>About</h1>
      <p className={styles.headline}>
        {about.name}: {about.headline}
      </p>
      <p>{about.intro}</p>

      {about.bodyMarkdown && (
        <section aria-labelledby="bio-heading">
          <h2 id="bio-heading" className={styles.srOnly}>
            Biography
          </h2>
          <Markdown>{about.bodyMarkdown}</Markdown>
        </section>
      )}

      {about.skills.length > 0 && (
        <section aria-labelledby="skills-heading">
          <h2 id="skills-heading">Skills</h2>
          <ul className={styles.skills}>
            {about.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </section>
      )}

      {about.links.length > 0 && (
        <section aria-labelledby="links-heading">
          <h2 id="links-heading">Links</h2>
          <ul className={styles.links}>
            {about.links.map((link) => (
              <li key={link.url + link.label}>
                <a
                  href={link.url}
                  {...(isExternal(link.url) ? { rel: "noopener noreferrer", target: "_blank" } : {})}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {resume && (
        <p>
          <a href={resume} download>
            Download resume
          </a>
        </p>
      )}
    </>
  );
}
