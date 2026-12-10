"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRIMARY_NAV } from "@/config/navigation";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop navigation (md and up). The current section is marked with aria-current. */
export function DesktopNav({ tone }: { tone: "light" | "dark" }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 md:block">
      <ul
        className={cn(
          "flex items-center gap-1 rounded-full p-1",
          tone === "dark" ? "bg-white/[0.04]" : "bg-cloud",
        )}
      >
        {PRIMARY_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center rounded-full px-4 text-[0.9375rem] font-medium transition-all duration-200",
                  tone === "dark"
                    ? active
                      ? "bg-white/[0.12] text-white"
                      : "text-mint hover:text-white"
                    : active
                      ? "bg-white text-ink shadow-soft"
                      : "text-ink-soft hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export { isActive };
