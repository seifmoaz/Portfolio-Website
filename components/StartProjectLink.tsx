"use client";

import type { MouseEvent, ReactNode } from "react";

// Photos further up the page change height as they load, which would push the
// form away from where the visitor just landed. Keep it in place until the
// page settles or they start scrolling, tapping or typing.
export function holdAtForm() {
  const form = document.getElementById("start");
  if (!form) return () => {};
  const align = () => form.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" });
  const resize = new ResizeObserver(align);
  const events = ["wheel", "touchstart", "pointerdown", "keydown"];
  const stop = () => {
    resize.disconnect();
    clearTimeout(timer);
    events.forEach((name) => window.removeEventListener(name, stop));
  };
  const timer = setTimeout(stop, 8000);
  events.forEach((name) => window.addEventListener(name, stop, { passive: true }));
  align();
  resize.observe(document.body);
  return stop;
}

// Jumps to the contact form on the homepage. `html{scroll-behavior:smooth}`
// makes a plain hash link glide past the whole page, so force an instant jump.
export function jumpToForm(e: MouseEvent) {
  if (!document.getElementById("start")) return;
  e.preventDefault();
  holdAtForm();
}

export default function StartProjectLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a className={className} href="#start" onClick={jumpToForm}>
      {children}
    </a>
  );
}
