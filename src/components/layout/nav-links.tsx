"use client";

import { LayoutGroup, MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PRIMARY_NAV } from "@/config/navigation";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const GLIDE = { type: "spring", stiffness: 520, damping: 42, mass: 0.7 } as const;

/**
 * Desktop navigation (md and up). A soft pill glides to the item under the
 * pointer or keyboard focus, and the marker for the current section slides
 * when the section changes. The current section is marked with aria-current.
 */
export function DesktopNav({ tone }: { tone: "light" | "dark" }) {
  const pathname = usePathname();
  const [hovered, setHovered] = useState<string | null>(null);
  const dark = tone === "dark";
  return (
    <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 md:block">
      <MotionConfig reducedMotion="user">
        <LayoutGroup id="main-nav">
          <ul
            onMouseLeave={() => setHovered(null)}
            className={cn(
              "flex items-center gap-1 rounded-full p-1",
              dark ? "bg-white/[0.04]" : "bg-cloud",
            )}
          >
            {PRIMARY_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href} className="relative">
                  {hovered === item.href && !active && (
                    <motion.span
                      layoutId="nav-hover"
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-0 rounded-full",
                        dark ? "bg-white/[0.06]" : "bg-white/70",
                      )}
                      transition={GLIDE}
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-0 rounded-full",
                        dark ? "bg-white/[0.12]" : "bg-white shadow-soft",
                      )}
                      transition={GLIDE}
                    >
                      <span
                        className={cn(
                          "absolute bottom-1 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full",
                          dark ? "bg-lime" : "bg-canopy-600",
                        )}
                      />
                    </motion.span>
                  )}
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onMouseEnter={() => setHovered(item.href)}
                    onFocus={() => setHovered(item.href)}
                    onBlur={() => setHovered(null)}
                    className={cn(
                      "relative flex h-9 items-center rounded-full px-4 text-[0.9375rem] font-medium transition-colors duration-200 outline-none focus-visible:ring-2",
                      dark
                        ? cn(
                            "focus-visible:ring-lime",
                            active ? "text-white" : "text-mint hover:text-white",
                          )
                        : cn(
                            "focus-visible:ring-canopy-600",
                            active ? "text-ink" : "text-ink-soft hover:text-ink",
                          ),
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </LayoutGroup>
      </MotionConfig>
    </nav>
  );
}

export { isActive };
