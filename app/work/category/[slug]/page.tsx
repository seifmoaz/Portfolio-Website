import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProjectCard from "@/components/ProjectCard";
import ScrollToTop from "@/components/ScrollToTop";
import { getWorkProjects, slugify } from "@/lib/notion";
import { mediaSrc } from "@/lib/notion-media";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateStaticParams() {
  const projects = await getWorkProjects();
  const categories = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
  return categories.map((category) => ({ slug: slugify(category) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const items = (await getWorkProjects()).filter((p) => slugify(p.category) === slug);
  if (items.length === 0) return {};
  const { category } = items[0];
  const cover = items.find((p) => p.cover && !p.cover.isVideo)?.cover;
  return pageMetadata({
    title: `${category} Photography & Video`,
    description: `${category} projects shot and edited by Seif Moaz, a Cairo-based creative director. Clients include ${items
      .slice(0, 4)
      .map((p) => p.name)
      .join(", ")}.`,
    path: `/work/category/${slug}`,
    image: mediaSrc(cover, { share: true }),
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = await getWorkProjects();
  const items = projects.filter((p) => slugify(p.category) === slug);
  if (items.length === 0) notFound();
  const category = items[0].category;

  return (
    <>
      <ScrollToTop />
      <Header active="work" />
      <main>
        <section className="wrap page-head">
          <h1>{category}</h1>
        </section>

        <section className="wrap category-block">
          <div className="category-full-grid">
            {items.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </section>

        <section className="wrap next-project">
          <Link href="/work">← Back to all work</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
