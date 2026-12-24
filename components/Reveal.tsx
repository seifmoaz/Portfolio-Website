"use client";

import type { ElementType, ComponentPropsWithoutRef } from "react";
import { revealRef } from "@/lib/reveal";

type RevealOwnProps<T extends ElementType> = {
  as?: T;
};

type RevealProps<T extends ElementType> = RevealOwnProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof RevealOwnProps<T>>;

// Fades its content in as it enters the screen. Wrap small pieces (a heading,
// one tile) rather than whole sections, so nothing waits on a tall block.
export default function Reveal<T extends ElementType = "div">({ as, children, ...rest }: RevealProps<T>) {
  const Tag = (as || "div") as ElementType;
  return (
    <Tag ref={revealRef} data-reveal="" {...rest}>
      {children}
    </Tag>
  );
}
