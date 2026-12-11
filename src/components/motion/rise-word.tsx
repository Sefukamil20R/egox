import type { ReactNode } from "react";

/**
 * One word of a headline rising out of a mask, after the homepage entrance
 * (`--intro-delay`) plus `delay` seconds. CSS only, so it starts at first
 * paint; the words stay in the text for screen readers and search.
 */
export function RiseWord({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
      <span
        className="inline-block"
        style={{
          animation: `word-rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) calc(var(--intro-delay, 0s) + ${delay}s) both`,
        }}
      >
        {children}
      </span>
    </span>
  );
}
