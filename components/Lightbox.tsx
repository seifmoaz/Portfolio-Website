"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type LightboxPhoto = { src: string; srcSet?: string; alt: string };

// Full-screen photo viewer. Built on a native modal <dialog>, which brings
// focus trapping, Esc to close, and returning focus to the tile that opened it.
export default function Lightbox({
  photos,
  startIndex,
  onClose,
}: {
  photos: LightboxPhoto[];
  startIndex: number;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(startIndex);
  const [loadedIndex, setLoadedIndex] = useState(-1);
  const count = photos.length;
  const photo = photos[index];

  const go = useCallback((step: 1 | -1) => setIndex((i) => (i + step + count) % count), [count]);
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      // Otherwise the close button takes focus, and Safari rings it on touch.
      dialog.focus();
    }
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, []);

  // Fetch the neighbours once the current photo is in, so stepping through
  // feels instant without competing with the photo being looked at.
  useEffect(() => {
    if (loadedIndex !== index) return;
    [index + 1, index - 1].forEach((i) => {
      const next = photos[(i + count) % count];
      const img = new Image();
      img.sizes = "100vw";
      if (next.srcSet) img.srcset = next.srcSet;
      img.src = next.src;
    });
  }, [loadedIndex, index, photos, count]);

  return (
    <dialog
      ref={dialogRef}
      className="lightbox"
      tabIndex={-1}
      aria-label="Photo viewer"
      onClose={onClose}
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onTouchStart={(e) => {
        // Two fingers means pinch-zoom, not a swipe.
        touchStart.current =
          e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      }}
      onTouchEnd={(e) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start || count < 2 || (window.visualViewport?.scale ?? 1) > 1.01) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="lightbox-stage" onClick={(e) => e.target === e.currentTarget && close()}>
        {loadedIndex !== index && <span className="lightbox-spinner" aria-hidden="true" />}
        <img
          key={index}
          className={loadedIndex === index ? "loaded" : undefined}
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setLoadedIndex(index);
          }}
          sizes="100vw"
          srcSet={photo.srcSet}
          src={photo.src}
          alt={photo.alt.trim() || `Photo ${index + 1}`}
          onLoad={() => setLoadedIndex(index)}
          onError={() => setLoadedIndex(index)}
        />
      </div>
      <button type="button" className="lightbox-btn close" aria-label="Close photo viewer" onClick={close}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {count > 1 && (
        <>
          <button type="button" className="lightbox-btn prev" aria-label="Previous photo" onClick={() => go(-1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <button type="button" className="lightbox-btn next" aria-label="Next photo" onClick={() => go(1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
          <p className="lightbox-count" aria-live="polite">
            {index + 1} / {count}
          </p>
        </>
      )}
    </dialog>
  );
}
