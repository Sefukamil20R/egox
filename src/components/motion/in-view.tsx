"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * Marks itself `data-inview="waiting"` when it mounts below the fold, `"in"`
 * the first time it scrolls into view and `"done"` once its entrance has
 * played, so children can play a one-off entrance: with
 * `group-data-[inview=waiting]/...` classes, or with the `reveal-stagger`
 * class, which rises its direct children in turn. Content already on screen,
 * without JavaScript or with reduced motion, is never hidden.
 */
export function InView({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "ul" | "ol" | "dl" | "span";
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"waiting" | "in" | "done" | undefined>(undefined);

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
          // Once played, step aside so children keep their own transitions.
          window.setTimeout(() => setState("done"), 1600);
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
