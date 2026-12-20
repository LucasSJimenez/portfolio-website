import type { Metadata } from "next";
import ProjectBrowser from "@/components/ProjectBrowser";

export const metadata: Metadata = {
  title: "Projects | Portfolio",
  description:
    "Browse data science, machine learning, and AI engineering projects. Filter by category and tag.",
};

export default function ProjectsPage() {
  return (
    <div className="container">
      <h1>Projects</h1>
      <ProjectBrowser />
    </div>
  );
}
