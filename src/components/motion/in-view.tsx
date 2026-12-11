"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * Marks itself `data-inview="waiting"` when it mounts below the fold and
 * `"in"` the first time it scrolls into view, so children can play a one-off
 * entrance with `group-data-[inview=waiting]/...` classes. Content already on
 * screen, without JavaScript or with reduced motion, is never hidden.
 */
export function InView({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "ul";
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"waiting" | "in" | undefined>(undefined);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (node.getBoundingClientRect().top < window.innerHeight) return;
    setState("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setState("in");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref as never} data-inview={state} className={className}>
      {children}
    </Tag>
  );
}
