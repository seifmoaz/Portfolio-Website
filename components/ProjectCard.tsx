import ProjectCardLink from "@/components/ProjectCardLink";
import type { WorkProject } from "@/lib/notion";

// Hands the browser only what a card shows, not the project's whole gallery.
export default function ProjectCard({ project }: { project: WorkProject }) {
  const { slug, name, category, cover, gallery } = project;
  const hasVideo = Boolean(cover?.isVideo) || gallery.some((g) => g.isVideo);
  return <ProjectCardLink project={{ slug, name, category, cover, hasVideo }} />;
}
