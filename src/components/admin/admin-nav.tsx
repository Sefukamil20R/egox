"use client";

import {
  LayoutDashboard,
  type LucideIcon,
  MessageSquareText,
  Sprout,
  TreeDeciduous,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/projects", label: "Projects", icon: Sprout, exact: false },
  { href: "/admin/trees", label: "Trees", icon: TreeDeciduous, exact: false },
  { href: "/admin/assistant", label: "Assistant", icon: MessageSquareText, exact: false },
] as const satisfies readonly { href: string; label: string; icon: LucideIcon; exact: boolean }[];

function active(pathname: string, item: (typeof ITEMS)[number]) {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Sections of the dashboard: a vertical list in the sidebar, a tab row on small screens. */
export function AdminNav({ layout }: { layout: "sidebar" | "bar" }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Management">
      <ul
        className={cn(layout === "sidebar" ? "flex flex-col gap-1" : "flex gap-1 overflow-x-auto")}
      >
        {ITEMS.map((item) => {
          const current = active(pathname, item);
          const Icon = item.icon;
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
                  layout === "sidebar"
                    ? "h-10 rounded-xl px-3 text-[0.9375rem]"
                    : "h-9 rounded-full px-3.5 text-sm",
                  current
                    ? "bg-white/[0.1] text-white"
                    : "text-mint hover:bg-white/[0.04] hover:text-white",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("size-4", current ? "text-lime" : "text-mint-muted")}
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
