import sharp from "sharp";
import { NextResponse } from "next/server";
import { getMediaFile } from "@/lib/notion";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Notion's signed file URLs stay valid for roughly an hour; cache well
// under that so this proxy re-checks before a link can go stale.
const CACHE_CONTROL = "public, max-age=1800";
// Processed images carry their own bytes, so they never go stale the way a
// signed link does. When the URL names the exact file version being served,
// the result can be cached permanently: replacing the file changes the URL.
const IMMUTABLE = "public, max-age=31536000, immutable";
const MAX_WIDTH = 2400; // safety cap regardless of what a caller asks for

// Logos are uploaded with wildly inconsistent padding baked into the file
// (some crop tight to the mark, some leave a lot of empty canvas around
// it), so a uniform CSS height alone still makes them look mismatched.
// `?trim=1` fetches the actual bytes and trims that padding away before
// serving, so every logo's visible mark fills the same box.
async function trimmedImageResponse(url: string, cacheControl: string): Promise<Response> {
  const imageRes = await fetch(url);
  if (!imageRes.ok) return new Response("Not found", { status: 404 });
  const buffer = Buffer.from(await imageRes.arrayBuffer());
  const processed = await sharp(buffer)
    .trim()
    .resize({ height: 240, fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
  return new Response(processed, {
    status: 200,
    headers: { "Content-Type": "image/png", "Cache-Control": cacheControl },
  });
}

// Work/Photography photos come straight from Notion at whatever resolution
// they were uploaded at — often full camera/export resolution (many MB).
// `?w=<px>` fetches the bytes, downsizes to what's actually needed on
// screen, and re-encodes as WebP, cutting typical file size by 80%+
// without a visible quality difference at display size.
async function resizedImageResponse(url: string, width: number, cacheControl: string): Promise<Response> {
  const imageRes = await fetch(url);
  if (!imageRes.ok) return new Response("Not found", { status: 404 });
  const buffer = Buffer.from(await imageRes.arrayBuffer());
  const processed = await sharp(buffer)
    .resize({ width: Math.min(width, MAX_WIDTH), fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  return new Response(processed, {
    status: 200,
    headers: { "Content-Type": "image/webp", "Cache-Control": cacheControl },
  });
}

// Link previews (WhatsApp, LinkedIn, X, ...) expect a 1200x630 landscape
// image, and not all of them accept WebP. Project covers have the client's
// logo in the middle, so a centered crop keeps it in frame.
async function shareImageResponse(url: string, cacheControl: string): Promise<Response> {
  const imageRes = await fetch(url);
  if (!imageRes.ok) return new Response("Not found", { status: 404 });
  const buffer = Buffer.from(await imageRes.arrayBuffer());
  const processed = await sharp(buffer)
    .resize({ width: 1200, height: 630, fit: "cover" })
    .flatten({ background: "#0A0A0A" })
    .jpeg({ quality: 82 })
    .toBuffer();
  return new Response(new Uint8Array(processed), {
    status: 200,
    headers: { "Content-Type": "image/jpeg", "Cache-Control": cacheControl },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ ref: string[] }> },
) {
  const { ref } = await params;
  const [pageId, property, indexRaw] = ref ?? [];
  const index = Number(indexRaw);

  if (!pageId || !property || !Number.isInteger(index)) {
    return new Response("Not found", { status: 404 });
  }

  // Resizing/re-encoding real photos is real CPU + a Notion API call per
  // request; this caps per-IP abuse without affecting normal page loads,
  // which stay well under this ceiling even on the busiest gallery pages.
  if (!rateLimit(`media:${clientIp(request)}`, 300, 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const requestedVersion = searchParams.get("v");
  const file = await getMediaFile(pageId, decodeURIComponent(property), index, requestedVersion);
  if (!file) {
    return new Response("Not found", { status: 404 });
  }

  const { url, version } = file;
  const cacheControl = requestedVersion === version ? IMMUTABLE : CACHE_CONTROL;
  const trim = searchParams.get("trim") === "1";
  const width = Number(searchParams.get("w"));

  try {
    if (trim) return await trimmedImageResponse(url, cacheControl);
    if (searchParams.get("share") === "1") return await shareImageResponse(url, cacheControl);
    if (Number.isFinite(width) && width > 0) return await resizedImageResponse(url, width, cacheControl);
  } catch (err) {
    console.error(`Media processing failed for ${pageId}/${property}/${index}:`, err);
    // Fall through to the plain redirect below rather than breaking the image entirely.
  }

  return new Response(null, {
    status: 307,
    headers: { Location: url, "Cache-Control": CACHE_CONTROL },
  });
}
