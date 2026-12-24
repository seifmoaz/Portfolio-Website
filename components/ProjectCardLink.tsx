"use client";

import { useState, ViewTransition } from "react";
import Link from "next/link";
import NotionMedia from "@/components/NotionMedia";
import type { WorkProject } from "@/lib/notion";
import { projectTransitionName } from "@/lib/notion-media";

export type CardProject = Pick<WorkProject, "slug" | "name" | "category" | "cover"> & { hasVideo: boolean };

export default function ProjectCardLink({ project }: { project: CardProject }) {
  const { slug, name, category, cover, hasVideo } = project;
  // Only the clicked card takes the shared name: a featured project is on the
  // Work page twice, and a transition name has to be unique on the page.
  const [opening, setOpening] = useState(false);
  const morphs = Boolean(cover && !cover.isVideo);

  const media = (
    <div className="project-card-media">
      {cover && <NotionMedia media={cover} alt={name} sizes="auto, (max-width: 600px) 68vw, 280px" />}
      {hasVideo && (
        <div className="play-dot">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M8 5v14l11-7-11-7z" fill="#0A0A0A" />
          </svg>
        </div>
      )}
    </div>
  );

  return (
    <Link
      className="project-card"
      href={`/work/${slug}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        setOpening(morphs);
      }}
    >
      <ViewTransition name={opening ? projectTransitionName(slug) : undefined} share="morph" default="none">
        {media}
      </ViewTransition>
      <div className="project-card-info">
        <span className="cat">{category}</span>
        <h3>{name}</h3>
      </div>
    </Link>
  );
}
