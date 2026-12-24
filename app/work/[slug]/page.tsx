import { ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import GalleryGrid from "@/components/GalleryGrid";
import ShowcaseVideoGrid from "@/components/ShowcaseVideoGrid";
import ScrollToTop from "@/components/ScrollToTop";
import { HERO_WIDTHS, mediaSrc, mediaSrcSet, projectTransitionName } from "@/lib/notion-media";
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
  return pageMetadata({
    title: category ? `${name} — ${category}` : name,
    description: summary || null,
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
  const projects = await getWorkProjects();
  const position = projects.findIndex((p) => p.slug === slug);
  if (position === -1) notFound();
  const project = projects[position];
  // Same order as Notion, looping back to the first project after the last.
  const next = projects.length > 1 ? projects[(position + 1) % projects.length] : null;
  const nextCover = next?.cover && !next.cover.isVideo ? next.cover : null;

  const coverSrc = mediaSrc(project.cover, { width: 1920 });

  return (
    <>
      <ScrollToTop />
      <Header active="work" />
      <main>
        <ViewTransition
          name={project.cover && !project.cover.isVideo ? projectTransitionName(slug) : undefined}
          share="morph"
          default="none"
        >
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
        </ViewTransition>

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

        {next && (
          <ViewTransition
            name={nextCover ? projectTransitionName(next.slug) : undefined}
            share="morph"
            default="none"
          >
            <Link className="next-up" href={`/work/${next.slug}`}>
              {nextCover && (
                <img
                  className="next-up-bg"
                  loading="lazy"
                  decoding="async"
                  sizes="100vw"
                  srcSet={mediaSrcSet(nextCover, HERO_WIDTHS)}
                  src={mediaSrc(nextCover, { width: 1400 })!}
                  alt=""
                />
              )}
              <span className="next-up-scrim"></span>
              <span className="wrap next-up-content">
                <span className="section-label">Next project</span>
                <span className="next-up-name">
                  {next.name} <span aria-hidden="true">→</span>
                </span>
                {next.category && <span className="next-up-cat">{next.category}</span>}
              </span>
            </Link>
          </ViewTransition>
        )}

        <section className="wrap project-actions">
          <Link className="btn-primary" href="/#start">Start a project</Link>
          <Link className="view-all" href="/work">← Back to all work</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
