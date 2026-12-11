"use client";

import { useEffect, useState } from "react";

/**
 * Whether floating controls (the assistant launcher, the list/map switch)
 * should be on screen. They step aside while the reader scrolls down, so
 * they never sit over what is being read, and come back on any scroll up,
 * near the top and at the end of the page.
 */
export function useDockVisible(): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const end = document.documentElement.scrollHeight - window.innerHeight;
        if (y < 120 || y > end - 24) setVisible(true);
        else if (Math.abs(y - last) > 8) setVisible(y < last);
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return visible;
}
