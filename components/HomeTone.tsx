"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Shifts the homepage background from black to white while the contact section
// (.about) holds the middle of the screen, then back to black after it.
export default function HomeTone({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const about = el?.querySelector(".about");
    if (!el || !about) return;
    // Light from when the section's top passes 45% of the screen height, so
    // Photography has mostly left while the page is still black, until its
    // bottom edge rises above 35%.
    const io = new IntersectionObserver(
      ([entry]) => {
        el.dataset.tone = entry.isIntersecting ? "light" : "dark";
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    io.observe(about);
    return () => io.disconnect();
  }, []);

  return (
    <div className="home-tone" data-tone="dark" ref={ref}>
      {children}
    </div>
  );
}
