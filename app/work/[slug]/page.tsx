import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import GalleryGrid from "@/components/GalleryGrid";
import ShowcaseVideoGrid from "@/components/ShowcaseVideoGrid";
import ScrollToTop from "@/components/ScrollToTop";
import { HERO_WIDTHS, mediaSrc, mediaSrcSet } from "@/lib/notion-media";
import { pageMetadata } from "@/lib/seo";
import { getWorkProjectBySlug, getWorkProjects } from "@/lib/notion";

export const revalidate = 60;

export async function generateStaticParams() {
  const projects = await getWorkProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getWorkProjectBySlug(slug);
  if (!project) return {};
  const { name, category, summary, cover } = project;
  const hasVideo = project.showcaseVideos.length > 0 || project.gallery.some((g) => g.isVideo);
  const hasPhotos = project.gallery.some((g) => !g.isVideo);
  const medium = hasVideo && hasPhotos ? "photography and video" : hasVideo ? "video" : "photography";
  return pageMetadata({
    title: category ? `${name} — ${category}` : name,
    description:
      summary ||
      `${name}${category ? ` (${category})` : ""}: ${medium} by Seif Moaz, a Cairo-based creative director, visual storyteller and editor.`,
    path: `/work/${slug}`,
    image: cover?.isVideo ? null : mediaSrc(cover, { share: true }),
  });
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getWorkProjectBySlug(slug);
  if (!project) notFound();

  const coverSrc = mediaSrc(project.cover, { width: 1920 });

  return (
    <>
      <ScrollToTop />
      <Header active="work" />
      <main>
        <section className="project-head">
          {coverSrc && (
            <img
              className="project-head-bg"
              src={coverSrc}
              srcSet={mediaSrcSet(project.cover, HERO_WIDTHS)}
              sizes="100vw"
              alt={`${project.name} cover`}
              fetchPriority="high"
            />
          )}
          <div className="project-head-scrim"></div>
          <div className="wrap project-head-content">
            <div className="project-head-top">
              <h1>{project.name}</h1>
              <div className="project-meta">
                {project.client && (
                  <div>
                    Client <b>{project.client}</b>
                  </div>
                )}
                {project.category && (
                  <div>
                    Category <b>{project.category}</b>
                  </div>
                )}
              </div>
            </div>
            {project.summary && <p className="project-desc">{project.summary}</p>}
          </div>
        </section>

        {project.showcaseVideos.length > 0 && (
          <section className="wrap showcase">
            <ShowcaseVideoGrid videos={project.showcaseVideos} />
          </section>
        )}

        {project.gallery.length === 0 && project.showcaseVideos.length === 0 ? (
          <section className="wrap gallery">
            <p className="empty-state">
              No media yet — add files to this project&apos;s Gallery or Video URLs property in Notion.
            </p>
          </section>
        ) : project.gallery.length > 0 ? (
          <section className="wrap gallery">
            <GalleryGrid items={project.gallery} alt={project.name} />
          </section>
        ) : null}

        <section className="wrap next-project">
          <Link href="/work">← Back to all work</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
