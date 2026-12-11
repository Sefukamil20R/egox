"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { TREE_STATUS_COLOR, TREE_STATUS_COLOR_DARK } from "@/components/ui/status-badge";
import { PITH, ringPath, type VisitRing } from "@/domain/visit-rings";
import { cn } from "@/lib/utils";

const C = 100;
const R = 90;

/**
 * A tree's visits as growth rings: the centre is the planting day and each
 * ring a dated monitoring visit, coloured by the condition seen. Interactive
 * rings can be explored by pointer, by tap, or with the arrow keys; the
 * caption names the visit, and the full history is always listed beside it.
 */
export function VisitRings({
  rings,
  seed,
  surface = "dark",
  captions,
  interactive = false,
  animate = true,
  delay = 0,
  className,
  label,
  weight,
}: {
  rings: VisitRing[];
  seed: number;
  surface?: "dark" | "light";
  /** One caption per ring id, e.g. "5 Oct 2026 · Healthy". Needed when interactive. */
  captions?: Record<string, string>;
  interactive?: boolean;
  animate?: boolean;
  /** Seconds before the first ring appears. */
  delay?: number;
  className?: string;
  /** Accessible summary of the rings. */
  label: string;
  /** Ring stroke in view-box units; defaults suit the small mark (7) or the large figure (2.4). */
  weight?: number;
}) {
  const reduce = useReducedMotion();
  const captionId = useId();
  const latest = rings.length - 1;
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? latest;
  const colors = surface === "dark" ? TREE_STATUS_COLOR_DARK : TREE_STATUS_COLOR;
  const small = !interactive;
  const stroke = weight ?? (small ? 7 : 2.4);
  const play = animate && !reduce;

  const pick = (clientX: number, clientY: number, box: DOMRect) => {
    const x = ((clientX - box.left) / box.width) * 200 - C;
    const y = ((clientY - box.top) / box.height) * 200 - C;
    const d = Math.hypot(x, y) / R;
    let best = 0;
    rings.forEach((ring, index) => {
      if (Math.abs(ring.radius - d) < Math.abs(rings[best]!.radius - d)) best = index;
    });
    setActive(best);
  };

  const svg = (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={cn("block size-full overflow-visible", interactive && "cursor-crosshair")}
      onPointerMove={
        interactive
          ? (e) => pick(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
          : undefined
      }
      onPointerDown={
        interactive
          ? (e) => pick(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
          : undefined
      }
      onPointerLeave={interactive ? () => setActive(null) : undefined}
    >
      <circle
        cx={C}
        cy={C}
        r={R * 1.04}
        className={surface === "dark" ? "fill-white/[0.035]" : "fill-cloud"}
      />
      {rings.map((ring, index) => {
        const dim = interactive && active !== null && index !== active;
        return (
          <motion.path
            key={ring.id}
            d={ringPath(C, C, ring.radius * R, seed)}
            fill="none"
            stroke={colors[ring.condition]}
            strokeWidth={interactive && index === shown ? stroke * 1.9 : stroke}
            strokeLinecap="round"
            style={{ transformBox: "view-box", transformOrigin: "100px 100px" }}
            initial={play ? { opacity: 0, scale: 0.82 } : false}
            animate={{ opacity: dim ? 0.35 : 1, scale: 1 }}
            transition={{
              opacity: { duration: play ? 0.5 : 0.15, delay: play ? delay + index * 0.11 : 0 },
              scale: {
                duration: 0.7,
                delay: play ? delay + index * 0.11 : 0,
                ease: [0.22, 1, 0.36, 1],
              },
            }}
          />
        );
      })}
      <circle
        cx={C}
        cy={C}
        r={small && !weight ? 9 : PITH * R * 0.32}
        className={surface === "dark" ? "fill-lime" : "fill-canopy-900"}
      />
    </svg>
  );

  if (!interactive) {
    return (
      <span role="img" aria-label={label} className={cn("inline-block", className)}>
        {svg}
      </span>
    );
  }

  return (
    <div className={className}>
      <div
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to step through visits.`}
        aria-describedby={captionId}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            setActive(Math.min(latest, shown + 1));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            setActive(Math.max(0, shown - 1));
          }
        }}
        onBlur={() => setActive(null)}
        className="aspect-square touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-4 focus-visible:ring-offset-canopy-950"
      >
        {svg}
      </div>
      <p
        id={captionId}
        aria-live="polite"
        className={cn(
          "mt-4 text-center font-mono text-[0.8125rem] tabular-nums",
          surface === "dark" ? "text-mint" : "text-ink-soft",
        )}
      >
        {rings[shown] ? (captions?.[rings[shown].id] ?? rings[shown].date) : null}
      </p>
    </div>
  );
}
