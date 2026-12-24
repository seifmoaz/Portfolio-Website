"use client";

const STAGGER_MS = 60;
const MAX_STEPS = 5;

let observer: IntersectionObserver | null = null;

// One observer shared by every element on the page. Items that enter the
// screen together arrive in the same callback, so they're staggered in
// reading order; anything already scrolled past is shown without a delay.
function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort(
          (a, b) =>
            a.boundingClientRect.top - b.boundingClientRect.top ||
            a.boundingClientRect.left - b.boundingClientRect.left,
        );
      let step = 0;
      for (const { target, boundingClientRect } of visible) {
        const el = target as HTMLElement;
        const passed = boundingClientRect.bottom <= 0;
        el.style.setProperty("--reveal-delay", passed ? "0ms" : `${Math.min(step++, MAX_STEPS) * STAGGER_MS}ms`);
        el.dataset.reveal = "in";
        observer?.unobserve(el);
      }
    },
    // The huge top margin counts everything above the screen as seen, so a
    // jump down the page (e.g. to /#start) never leaves blanks behind it.
    { rootMargin: "100000px 0px -6% 0px" },
  );
  return observer;
}

// Ref callback for any element rendered with data-reveal="".
export function revealRef(el: HTMLElement | null) {
  if (!el || el.dataset.reveal === "in") return;
  getObserver().observe(el);
  return () => observer?.unobserve(el);
}
