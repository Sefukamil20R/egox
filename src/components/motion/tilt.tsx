"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { ReactNode } from "react";

/**
 * Tilts its content a few degrees towards the pointer, in 3D, with a soft
 * spring, like holding a map up to the light. Only for fine pointers (a
 * mouse or trackpad) and never under reduced motion; transform only.
 */
export function Tilt({
  children,
  max = 4,
  className,
}: {
  children: ReactNode;
  /** Largest tilt in degrees. */
  max?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 140, damping: 18, mass: 0.6 };
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-max, max]), spring);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [max, -max]), spring);

  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div className={className} style={{ perspective: 1400 }}>
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          x.set((e.clientX - box.left) / box.width - 0.5);
          y.set((e.clientY - box.top) / box.height - 0.5);
        }}
        onPointerLeave={() => {
          x.set(0);
          y.set(0);
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
