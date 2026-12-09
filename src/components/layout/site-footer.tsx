import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { ETHIOPIA_OUTLINE } from "@/config/ethiopia";
import { PRIMARY_NAV } from "@/config/navigation";

export function SiteFooter() {
  const explore = PRIMARY_NAV.filter((item) => item.href !== "/about");

  return (
    <footer className="mt-auto bg-ink text-paper">
      <div className="page-container grid gap-12 py-14 md:grid-cols-12 md:gap-8 md:py-16">
        <div className="md:col-span-5">
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-7 text-moss-100" />
            <span className="text-[1.0625rem] font-bold tracking-[-0.01em]">E-GOX</span>
          </div>
          <p className="mt-5 max-w-sm font-display text-[1.625rem] leading-snug">
            Making environmental action in Ethiopia visible, accessible and traceable.
          </p>
        </div>

        <nav aria-label="Footer" className="md:col-span-3">
          <h2 className="eyebrow text-mist">Explore</h2>
          <ul className="mt-4 space-y-2.5">
            {explore.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-paper/90 transition-colors hover:text-paper hover:underline hover:underline-offset-4"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/about"
                className="text-paper/90 transition-colors hover:text-paper hover:underline hover:underline-offset-4"
              >
                About E-GOX
              </Link>
            </li>
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="eyebrow text-mist">Data and sources</h2>
          <ul className="mt-4 space-y-3 text-[0.9375rem] leading-relaxed text-mist">
            <li>
              Projects, trees, contributors and monitoring records are fictional sample data.
              Locations are approximate.
            </li>
            <li>
              Country outline:{" "}
              <a
                href={ETHIOPIA_OUTLINE.sourceUrl}
                className="text-paper/90 underline decoration-mist/50 underline-offset-4 hover:decoration-paper"
              >
                Natural Earth
              </a>{" "}
              (public domain).
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-paper/15">
        <p className="page-container py-6 text-sm text-mist">
          E-GOX is an independent platform. It is not an official, governmental or institutional
          platform, and nothing on it has been independently verified.
        </p>
      </div>
    </footer>
  );
}
