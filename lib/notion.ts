import { createHash } from "crypto";
import { cache } from "react";
import { Client, collectPaginatedAPI, isFullDatabase, isFullPage } from "@notionhq/client";
import type { PageObjectResponse } from "@notionhq/client";

const token = process.env.NOTION_TOKEN;

export const notion = token ? new Client({ auth: token }) : null;

// Sample content is only for working locally without Notion credentials.
// The live site must never show it, whatever state Notion is in.
export const SHOW_PLACEHOLDERS = !notion && process.env.NODE_ENV !== "production";

export type MediaRef = {
  pageId: string;
  property: string;
  index: number;
  isVideo: boolean;
  version: string;
};

export type LogoItem = {
  id: string;
  name: string;
  logo: MediaRef | null;
  href: string | null;
};

export type WorkCategory = "F&B" | "Brand Content" | "Event Coverage" | "Sports";

// A client deliverable meant to be watched with sound/controls, hosted on
// Bunny Stream rather than uploaded to Notion — HLS gives it real
// adaptive-bitrate streaming, which a decorative muted loop doesn't need.
export type ShowcaseVideo = {
  url: string;
  poster: string | null;
  ratio: number | null;
};

export type WorkProject = {
  id: string;
  name: string;
  slug: string;
  category: string;
  featured: boolean;
  summary: string;
  client: string;
  cover: MediaRef | null;
  gallery: MediaRef[];
  showcaseVideos: ShowcaseVideo[];
};

export type PhotographyItem = {
  id: string;
  caption: string;
  image: MediaRef | null;
};

const dataSourceIdCache = new Map<string, string>();

async function resolveDataSourceId(notion: Client, databaseId: string): Promise<string> {
  const cached = dataSourceIdCache.get(databaseId);
  if (cached) return cached;
  const db = await notion.databases.retrieve({ database_id: databaseId });
  if (!isFullDatabase(db) || db.data_sources.length === 0) {
    throw new Error(`Notion database ${databaseId} has no readable data source`);
  }
  const id = db.data_sources[0].id;
  dataSourceIdCache.set(databaseId, id);
  return id;
}

function isVideoFilename(name: string): boolean {
  return /\.(mp4|mov|webm|m4v)$/i.test(name);
}

function getTitle(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  return p?.type === "title" ? p.title.map((t) => t.plain_text).join("") : "";
}

function getRichText(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  return p?.type === "rich_text" ? p.rich_text.map((t) => t.plain_text).join("") : "";
}

function getCheckbox(page: PageObjectResponse, prop: string): boolean {
  const p = page.properties[prop];
  return p?.type === "checkbox" ? p.checkbox : false;
}

function getSelectName(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  return p?.type === "select" && p.select ? p.select.name : "";
}

function getUrl(page: PageObjectResponse, prop: string): string | null {
  const p = page.properties[prop];
  return p?.type === "url" ? p.url : null;
}

function getRelationIds(page: PageObjectResponse, prop: string): string[] {
  const p = page.properties[prop];
  return p?.type === "relation" ? p.relation.map((r) => r.id) : [];
}

type NotionFile = Extract<PageObjectResponse["properties"][string], { type: "files" }>["files"][number];

function fileUrl(file: NotionFile): string {
  return "external" in file ? file.external.url : file.file.url;
}

// Notion re-signs its file URLs constantly, but the path identifies the
// upload itself, so hashing only that gives a key that changes exactly when
// the file does.
function fileVersion(url: string): string {
  return createHash("sha1").update(url.split("?")[0]).digest("hex").slice(0, 10);
}

function toMediaRefs(page: PageObjectResponse, prop: string): MediaRef[] {
  const p = page.properties[prop];
  if (p?.type !== "files") return [];
  return p.files.map((file, index) => ({
    pageId: page.id,
    property: prop,
    index,
    isVideo: isVideoFilename(file.name),
    version: fileVersion(fileUrl(file)),
  }));
}

function toMediaRef(page: PageObjectResponse, prop: string): MediaRef | null {
  return toMediaRefs(page, prop)[0] ?? null;
}

// Every page needs the full project list, so without this each page render
// would re-check every video on the site against Bunny — enough simultaneous
// requests during a build to make them time out. Failures (null) aren't kept.
const BUNNY_TTL = 10 * 60 * 1000;

function memoize<T>(lookup: (url: string) => Promise<T | null>): (url: string) => Promise<T | null> {
  const entries = new Map<string, { value: Promise<T | null>; expires: number }>();
  return (url) => {
    const hit = entries.get(url);
    if (hit && hit.expires > Date.now()) return hit.value;
    const value = lookup(url);
    entries.set(url, { value, expires: Date.now() + BUNNY_TTL });
    value.then((result) => {
      if (result === null) entries.delete(url);
    });
    return value;
  };
}

// Bunny Stream serves a thumbnail in the same per-video directory as every
// other file for it (the HLS playlist, an MP4 rendition, ...) — derive it
// by swapping whatever filename is there for thumbnail.jpg. A poster
// matters beyond "looks nicer while loading": without one, a <video> has no
// intrinsic size until its metadata loads, and mobile Safari defers that
// network request until the visitor interacts with the video — so a
// height:auto box sits collapsed to the browser's blank fallback size
// indefinitely. The poster image loads like any normal <img>, giving the
// box a real size immediately.
function deriveBunnyThumbnail(url: string): string | null {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split("/");
    if (segments.length < 2 || !segments[segments.length - 1]) return null;
    segments[segments.length - 1] = "thumbnail.jpg";
    parsed.pathname = segments.join("/");
    return parsed.toString();
  } catch {
    return null;
  }
}

// Mobile Safari defers loading a <video>'s network data (and so its
// `loadedmetadata` event) until the user interacts with it, so a layout
// that only learns a video's aspect ratio from the client would sit stuck
// at a fallback shape indefinitely on phones — the exact "everything is
// 16:9 with black bars" bug this fixes. Reading the resolution out of the
// HLS master playlist at request time instead means the real aspect ratio
// is already known on first paint, no client-side load required.
async function fetchHlsRatio(url: string, attempt = 0): Promise<number | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HLS playlist fetch failed: ${res.status}`);
    const text = await res.text();
    const match = text.match(/RESOLUTION=(\d+)x(\d+)/);
    if (!match) return null;
    const w = Number(match[1]);
    const h = Number(match[2]);
    return w && h ? w / h : null;
  } catch (err) {
    // A freshly-uploaded video's manifest can be momentarily slow or not
    // quite ready yet — one retry avoids that transient blip permanently
    // baking a wrong fallback ratio into an ISR-cached page.
    if (attempt < 1) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return fetchHlsRatio(url, attempt + 1);
    }
    console.error(`HLS ratio lookup failed for ${url}:`, err);
    return null;
  }
}

// Bunny renames the main thumbnail (thumbnail_<hash>.jpg) once a custom one
// is picked in its dashboard, so the derived thumbnail.jpg can 404. The
// auto-generated thumbnail_1.jpg stays in place either way, so use it
// whenever the main one is missing or can't be confirmed (e.g. a timeout).
const mainPosterExists = memoize(async (main: string): Promise<boolean | null> => {
  try {
    const res = await fetch(main, { method: "HEAD", signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return null;
  }
});

// These clips play in a plain <video>, and not every browser can stream HLS
// there. Bunny keeps an MP4 next to the playlist, so use that when it exists.
async function toPlainVideo(videoUrl: string): Promise<string> {
  if (!videoUrl.endsWith("/playlist.m3u8")) return videoUrl;
  const mp4 = videoUrl.replace(/playlist\.m3u8$/, "play_720p.mp4");
  try {
    const res = await fetch(mp4, { method: "HEAD", next: { revalidate: 86400 } });
    return res.ok ? mp4 : videoUrl;
  } catch {
    return videoUrl;
  }
}

async function resolvePoster(videoUrl: string): Promise<string | null> {
  const main = deriveBunnyThumbnail(videoUrl);
  if (!main || (await mainPosterExists(main))) return main;
  return main.replace(/thumbnail\.jpg$/, "thumbnail_1.jpg");
}

const getHlsRatio = memoize((url) => fetchHlsRatio(url));

// True only when Bunny says the video doesn't exist. A timeout or server error
// isn't proof, so those videos stay on the page.
async function isDeletedVideo(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
    return res.status === 404;
  } catch {
    return false;
  }
}

async function getShowcaseVideos(page: PageObjectResponse, prop: string): Promise<ShowcaseVideo[]> {
  const urls = getRichText(page, prop)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const videos = await Promise.all(
    urls.map(async (url) => {
      const [poster, ratio] = await Promise.all([resolvePoster(url), getHlsRatio(url)]);
      if (ratio === null && (await isDeletedVideo(url))) return null;
      return { url, poster, ratio };
    }),
  );
  return videos.filter((video) => video !== null);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Errors are deliberately not caught here: a failed regeneration makes
// Next.js keep serving the last good page, whereas returning [] would get an
// empty page (or 404s for every project) cached as if it were real content.
async function queryPublishedRows(databaseId: string | undefined): Promise<PageObjectResponse[]> {
  if (!notion || !databaseId) return [];
  const dataSourceId = await resolveDataSourceId(notion, databaseId);
  const rows = await collectPaginatedAPI(notion.dataSources.query, {
    data_source_id: dataSourceId,
    filter: { property: "Published", checkbox: { equals: true } },
    sorts: [{ property: "Order", direction: "ascending" }],
  });
  return rows.filter(isFullPage);
}

export async function getLogos(): Promise<LogoItem[]> {
  const [rows, projects] = await Promise.all([
    queryPublishedRows(process.env.NOTION_LOGOS_DB_ID),
    getWorkProjects(),
  ]);
  const slugByProjectId = new Map(projects.map((p) => [p.id, p.slug]));

  return rows.map((page) => {
    const [projectId] = getRelationIds(page, "Project");
    const projectSlug = projectId ? slugByProjectId.get(projectId) : undefined;
    return {
      id: page.id,
      name: getTitle(page, "Name"),
      logo: toMediaRef(page, "Logo"),
      href: projectSlug ? `/work/${projectSlug}` : getUrl(page, "Link"),
    };
  });
}

export const getWorkProjects = cache(async (): Promise<WorkProject[]> => {
  const rows = await queryPublishedRows(process.env.NOTION_WORK_DB_ID);
  return Promise.all(
    rows.map(async (page) => {
      const name = getTitle(page, "Name");
      const slugField = getRichText(page, "Slug");
      return {
        id: page.id,
        name,
        slug: slugField || slugify(name),
        category: getSelectName(page, "Category"),
        featured: getCheckbox(page, "Featured"),
        summary: getRichText(page, "Summary"),
        client: getRichText(page, "Client"),
        cover: toMediaRef(page, "Cover"),
        gallery: toMediaRefs(page, "Gallery"),
        showcaseVideos: await getShowcaseVideos(page, "Video URLs"),
      };
    }),
  );
});

export async function getWorkProjectBySlug(slug: string): Promise<WorkProject | null> {
  const projects = await getWorkProjects();
  return projects.find((p) => p.slug === slug) ?? null;
}

export type Moment = {
  id: string;
  videoUrl: string;
  poster: string | null;
  caption: string;
  projectSlug: string | null;
};

// "Moments from recent campaigns" on the home page — its own database so
// each clip can be reordered/added independently of a project's own
// gallery, linked to a Work Project via a relation so clicking one takes
// the visitor to that project's page.
export async function getMoments(limit = 8): Promise<Moment[]> {
  const [rows, projects] = await Promise.all([
    queryPublishedRows(process.env.NOTION_MOMENTS_DB_ID),
    getWorkProjects(),
  ]);
  const slugByProjectId = new Map(projects.map((p) => [p.id, p.slug]));

  const moments = rows
    .map((page) => {
      const videoUrl = getUrl(page, "Video URL");
      if (!videoUrl) return null;
      const [projectId] = getRelationIds(page, "Projects");
      return {
        id: page.id,
        videoUrl,
        caption: getTitle(page, "Caption"),
        projectSlug: projectId ? (slugByProjectId.get(projectId) ?? null) : null,
      };
    })
    .filter((m) => m !== null)
    .slice(0, limit);
  return Promise.all(
    moments.map(async (m) => {
      const [videoUrl, poster] = await Promise.all([toPlainVideo(m.videoUrl), resolvePoster(m.videoUrl)]);
      return { ...m, videoUrl, poster };
    }),
  );
}

export type Testimonial = {
  id: string;
  who: string;
  quote: string;
};

export async function getTestimonials(): Promise<Testimonial[]> {
  const rows = await queryPublishedRows(process.env.NOTION_TESTIMONIALS_DB_ID);
  return rows
    .map((page) => ({
      id: page.id,
      who: getTitle(page, "Name"),
      quote: getRichText(page, "Quote"),
    }))
    .filter((t) => t.quote);
}

export async function getPhotographyItems(): Promise<PhotographyItem[]> {
  const rows = await queryPublishedRows(process.env.NOTION_PHOTOGRAPHY_DB_ID);
  return rows.map((page) => ({
    id: page.id,
    caption: getTitle(page, "Caption"),
    image: toMediaRef(page, "Image"),
  }));
}

// A gallery's images all live on one Notion page, so share a single lookup
// between them instead of spending Notion's rate limit on one per image. Kept
// far shorter than the ~1 hour its signed links last.
const PAGE_TTL = 5 * 60 * 1000;
const pageLookups = new Map<string, { page: ReturnType<Client["pages"]["retrieve"]>; expires: number }>();

function retrievePage(notion: Client, pageId: string, fresh: boolean) {
  const hit = pageLookups.get(pageId);
  if (hit && !fresh && hit.expires > Date.now()) return hit.page;
  const page = notion.pages.retrieve({ page_id: pageId });
  pageLookups.set(pageId, { page, expires: Date.now() + PAGE_TTL });
  page.catch(() => pageLookups.delete(pageId));
  return page;
}

export async function getMediaFile(
  pageId: string,
  property: string,
  index: number,
  expectedVersion?: string | null,
  fresh = false,
): Promise<{ url: string; version: string } | null> {
  if (!notion) return null;
  try {
    const page = await retrievePage(notion, pageId, fresh);
    if (!isFullPage(page)) return null;
    const prop = page.properties[property];
    if (prop?.type !== "files") return null;
    const file = prop.files[index];
    const url = file && fileUrl(file);
    const version = url && fileVersion(url);
    // The remembered page may predate a file that was just added or replaced.
    if (!fresh && expectedVersion && version !== expectedVersion) {
      return getMediaFile(pageId, property, index, expectedVersion, true);
    }
    return url && version ? { url, version } : null;
  } catch (err) {
    console.error(`Notion media lookup failed for ${pageId}/${property}/${index}:`, err);
    return null;
  }
}
