"use client";

import { motion, useReducedMotion, useScroll } from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * A vertical thread that fills as the reader scrolls through a list, lighting
 * each step (`[data-step]`) as the thread reaches it. Steps start lit and
 * dim only once the script runs, so nothing is hidden without JavaScript or
 * with reduced motion.
 */
export function ScrollThread({
  children,
  className,
  lineClassName = "left-[1.4375rem] top-8 bottom-8",
}: {
  children: ReactNode;
  className?: string;
  /** Position of the thread inside the wrapper. */
  lineClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });

  useEffect(() => {
    const root = ref.current;
    if (!root || reduce) return;
    const steps = [...root.querySelectorAll<HTMLElement>("[data-step]")];
    const light = () => {
      const line = window.innerHeight * 0.62;
      for (const step of steps) {
        step.dataset.lit = String(step.getBoundingClientRect().top < line);
      }
    };
    light();
    window.addEventListener("scroll", light, { passive: true });
    window.addEventListener("resize", light);
    return () => {
      window.removeEventListener("scroll", light);
      window.removeEventListener("resize", light);
      for (const step of steps) delete step.dataset.lit;
    };
  }, [reduce]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <span aria-hidden="true" className={cn("absolute w-px bg-line-strong", lineClassName)} />
      <motion.span
        aria-hidden="true"
        className={cn(
          "absolute w-[3px] origin-top -translate-x-px rounded-full bg-lime-ink",
          lineClassName,
        )}
        style={{ scaleY: reduce ? 1 : scrollYProgress }}
      />
      {children}
    </div>
  );
}
