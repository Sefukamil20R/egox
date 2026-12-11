"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Opens every new page at its top. Next.js only scrolls far enough to bring a
 * new page into view, so a link clicked deep in a long page could land part
 * way down the next one. Links to an anchor (#section) keep their target, and
 * the browser's back and forward buttons keep restoring the previous position.
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const first = useRef(true);
  const historyMove = useRef(false);

  useEffect(() => {
    const onPop = () => {
      historyMove.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (historyMove.current) {
      historyMove.current = false;
      return;
    }
    if (window.location.hash) return;
    const top = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    top();
    // Once more after the new page has painted, in case content above shifted.
    const frame = requestAnimationFrame(top);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
