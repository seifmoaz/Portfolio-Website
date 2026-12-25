"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Lightbox from "@/components/Lightbox";
import { revealRef } from "@/lib/reveal";
import { layoutMasonry, type Placement } from "@/lib/masonry";

export type PinItem = {
  key: string;
  src: string;
  srcSet?: string;
  fullSrcSet?: string;
  alt: string;
  isVideo?: boolean;
};

const DEFAULT_RATIO = 0.8; // portrait-ish guess used before an item's real size is known

function columnsForWidth(width: number): number {
  if (width <= 560) return 2;
  if (width <= 860) return 3;
  if (width <= 1100) return 4;
  return 6;
}

export default function PinterestGrid({ items, reveal = false }: { items: PinItem[]; reveal?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const photoItems = useMemo(() => items.filter((item) => !item.isVideo), [items]);
  const photos = useMemo(
    () => photoItems.map(({ src, srcSet, fullSrcSet, alt }) => ({ src, srcSet: fullSrcSet ?? srcSet, alt })),
    [photoItems],
  );
  const [containerWidth, setContainerWidth] = useState(0);
  const videoObservers = useRef<Map<string, IntersectionObserver>>(new Map());

  const measure = useCallback(() => {
    const el = containerRef.current;
    if (el) setContainerWidth(el.clientWidth);
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [measure]);

  // The homepage's few photos start loading well before they're reached: the
  // browser's own lazy-loading distance is too short for a quick phone scroll.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = containerRef.current;
    if (!reveal || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "1800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reveal]);

  // Clean up any still-attached video observers when the whole grid unmounts.
  useEffect(() => {
    const observers = videoObservers.current;
    return () => observers.forEach((io) => io.disconnect());
  }, []);

  const recordRatio = (key: string, ratio: number) => {
    if (!ratio || !Number.isFinite(ratio)) return;
    setRatios((prev) => (prev[key] ? prev : { ...prev, [key]: ratio }));
  };

  // Plays a video only while it's actually in (or near) the viewport, rather
  // than every video on the grid trying to autoplay/download at once.
  const attachVideoRef = (key: string) => (video: HTMLVideoElement | null) => {
    videoObservers.current.get(key)?.disconnect();
    videoObservers.current.delete(key);
    if (!video) return;
    if (video.readyState >= 1 && video.videoWidth && video.videoHeight) {
      recordRatio(key, video.videoWidth / video.videoHeight);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { rootMargin: "200px" },
    );
    io.observe(video);
    videoObservers.current.set(key, io);
  };

  const numColumns = containerWidth > 0 ? columnsForWidth(containerWidth) : 6;
  const gap = numColumns <= 2 ? 14 : 22;

  const { placements, height } = useMemo(() => {
    if (!containerWidth) return { placements: [] as Placement[], height: 0 };
    const withRatios = items.map((item) => ({ key: item.key, ratio: ratios[item.key] ?? DEFAULT_RATIO }));
    return layoutMasonry(withRatios, numColumns, containerWidth, gap);
  }, [items, ratios, numColumns, containerWidth, gap]);

  const placementByKey = useMemo(() => {
    const map = new Map<string, Placement>();
    placements.forEach((p) => map.set(p.key, p));
    return map;
  }, [placements]);

  // Holds a screen of space until measured, so what follows (the footer, the
  // next project) doesn't show up under the header while a page fades in.
  return (
    <div className="pin-grid" ref={containerRef} style={{ position: "relative", height: containerWidth ? height : "100vh" }}>
      {items.map((item) => {
        const p = placementByKey.get(item.key);
        const style: CSSProperties = p
          ? { position: "absolute", left: p.left, top: p.top, width: p.width, height: p.height }
          : { position: "absolute", visibility: "hidden" };
        return (
          <div
            key={item.key}
            className={`pin-item${item.isVideo || ratios[item.key] ? "" : " media-loading"}`}
            style={style}
            ref={reveal && p ? revealRef : undefined}
            data-reveal={reveal ? "" : undefined}
          >
            {item.isVideo ? (
              <video
                muted
                loop
                playsInline
                preload="metadata"
                ref={attachVideoRef(item.key)}
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth && v.videoHeight) recordRatio(item.key, v.videoWidth / v.videoHeight);
                }}
              >
                <source src={item.src} />
              </video>
            ) : (
              <button
                type="button"
                className="photo-open"
                aria-label={`View photo ${photoItems.indexOf(item) + 1} full screen`}
                onClick={() => setOpenIndex(photoItems.indexOf(item))}
              >
                <img
                  loading={near ? "eager" : "lazy"}
                  decoding="async"
                  sizes={p ? `${Math.round(p.width)}px` : "(max-width: 760px) 50vw, 17vw"}
                  srcSet={item.srcSet}
                  src={item.src}
                  alt={item.alt}
                  onError={() => recordRatio(item.key, DEFAULT_RATIO)}
                  ref={(img) => {
                    if (img && img.complete && img.naturalWidth && img.naturalHeight) {
                      recordRatio(item.key, img.naturalWidth / img.naturalHeight);
                    }
                  }}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (img.naturalWidth && img.naturalHeight) recordRatio(item.key, img.naturalWidth / img.naturalHeight);
                  }}
                />
              </button>
            )}
          </div>
        );
      })}
      {openIndex !== null && (
        <Lightbox photos={photos} startIndex={openIndex} onClose={() => setOpenIndex(null)} />
      )}
    </div>
  );
}
