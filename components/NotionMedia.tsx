"use client";

import { useCallback, useState } from "react";
import { CARD_WIDTHS, mediaSrc, mediaSrcSet } from "@/lib/notion-media";
import type { MediaRef } from "@/lib/notion";
import { useAutoplayInView } from "@/lib/useAutoplayInView";

export default function NotionMedia({
  media,
  alt,
  className,
  trim,
  sizes,
}: {
  media: MediaRef | null | undefined;
  alt: string;
  className?: string;
  trim?: boolean;
  sizes?: string;
}) {
  const playRef = useAutoplayInView();
  const [loading, setLoading] = useState(!trim);
  // The image may have finished before React attached its load handler.
  const imgRef = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete) setLoading(false);
  }, []);

  if (media?.isVideo) {
    const src = mediaSrc(media);
    if (!src) return null;
    return (
      <video ref={playRef} className={className} muted loop playsInline preload="metadata">
        <source src={src} />
      </video>
    );
  }

  const src = mediaSrc(media, trim ? { trim } : { width: 700 });
  if (!src) return null;
  return (
    <img
      ref={imgRef}
      className={[className, loading && "media-loading"].filter(Boolean).join(" ") || undefined}
      loading="lazy"
      decoding="async"
      sizes={trim ? undefined : sizes}
      srcSet={trim ? undefined : mediaSrcSet(media, CARD_WIDTHS)}
      src={src}
      alt={alt}
      onLoad={() => setLoading(false)}
      onError={() => setLoading(false)}
    />
  );
}
