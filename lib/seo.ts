import type { Metadata } from "next";

export const SITE_URL = "https://seifmoaz.com";
export const SITE_NAME = "Seif Moaz";

const DEFAULT_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630 };

// Next.js replaces a parent's openGraph/twitter objects wholesale rather than
// merging them, so every page has to spell out the full set.
export function pageMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string;
  // null leaves the tag out, so search engines pick their own snippet.
  description: string | null;
  path: string;
  image?: string | null;
}): Metadata {
  const images = [image ? { url: image, width: 1200, height: 630, alt: title } : DEFAULT_IMAGE];
  const social = description ? { description } : {};
  const fullTitle = `${title} — ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle, ...social, url: path, siteName: SITE_NAME, type: "website", images },
    twitter: { card: "summary_large_image", title: fullTitle, ...social, images },
  };
}
