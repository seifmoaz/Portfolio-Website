import type { MediaRef } from "./notion";

type MediaOptions = { trim?: boolean; width?: number; share?: boolean };

// Kept to a few sizes on purpose: each one is processed and cached
// separately the first time somebody asks for it.
export const GRID_WIDTHS = [480, 960, 1400];
export const CARD_WIDTHS = [480, 700, 960];
export const HERO_WIDTHS = [960, 1400, 1920];

export function mediaSrc(ref: MediaRef | null | undefined, options?: MediaOptions): string | null {
  if (!ref) return null;
  const base = `/api/media/${ref.pageId}/${encodeURIComponent(ref.property)}/${ref.index}`;
  // Resizing/trimming only applies to images — video is always served as-is.
  if (ref.isVideo) return base;
  const params = new URLSearchParams();
  if (options?.trim) params.set("trim", "1");
  else if (options?.share) params.set("share", "1");
  else if (options?.width) params.set("w", String(options.width));
  // Changes whenever the file is replaced in Notion, which is what lets the
  // media route cache processed images for good.
  params.set("v", ref.version);
  return `${base}?${params}`;
}

export function mediaSrcSet(ref: MediaRef | null | undefined, widths: number[]): string | undefined {
  if (!ref || ref.isVideo) return undefined;
  return widths.map((width) => `${mediaSrc(ref, { width })} ${width}w`).join(", ");
}

// Shared by a project's card and its page header, so the browser can animate
// one into the other. Limited to characters that are safe in a CSS name.
export function projectTransitionName(slug: string): string {
  return `project-${slug.replace(/[^\w-]/g, "_")}`;
}
