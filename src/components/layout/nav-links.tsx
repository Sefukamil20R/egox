"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRIMARY_NAV } from "@/config/navigation";
import { cx } from "@/lib/cx";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop navigation (md and up). The current section is marked with aria-current. */
export function DesktopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {PRIMARY_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "relative flex h-16 items-center px-3 text-[0.9375rem] font-medium transition-colors",
                  "after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:origin-left after:bg-moss-700 after:transition-transform after:duration-200 after:ease-[var(--ease-out-soft)]",
                  active
                    ? "text-ink after:scale-x-100"
                    : "text-ink-soft after:scale-x-0 hover:text-ink hover:after:scale-x-100 hover:after:bg-rule-strong",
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
