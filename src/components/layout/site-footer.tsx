import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { MAP_VIEW_HREF, PRIMARY_NAV } from "@/config/navigation";

const linkClasses = "text-mint transition-colors hover:text-white";

/** Year shown in the copyright line. Fixed at build time. */
const COPYRIGHT_YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="on-dark mt-auto bg-canopy-950 text-white">
      <div className="page-container grid gap-12 pt-16 pb-12 md:grid-cols-12 md:gap-8 md:pt-20">
        <div className="md:col-span-6">
          <Wordmark tone="dark" />
          <p className="mt-6 max-w-sm font-display text-2xl leading-tight font-medium tracking-tight text-white">
            Environmental action in Ethiopia, made visible and easy to follow.
          </p>
        </div>

        <nav aria-label="Footer" className="md:col-span-3">
          <h2 className="kicker text-mint-muted">Explore</h2>
          <ul className="mt-4 space-y-3 text-[0.9375rem]">
            <li>
              <Link href="/" className={linkClasses}>
                Home
              </Link>
            </li>
            {PRIMARY_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClasses}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={MAP_VIEW_HREF} className={linkClasses}>
                Project map
              </Link>
            </li>
          </ul>
        </nav>

        <div className="md:col-span-3">
          <h2 className="kicker text-mint-muted">Company</h2>
          <ul className="mt-4 space-y-3 text-[0.9375rem]">
            <li>
              <Link href="/about" className={linkClasses}>
                Our mission
              </Link>
            </li>
            <li>
              <Link href="/about#how-records-connect" className={linkClasses}>
                How records connect
              </Link>
            </li>
            <li>
              <Link href="/about#credits" className={linkClasses}>
                Maps and credits
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/[0.08]">
        <div className="page-container flex flex-col gap-2 py-6 text-sm text-mint-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {COPYRIGHT_YEAR} E-GOX. All rights reserved.</p>
          <p>Ethiopia Green Opportunity Exchange</p>
        </div>
      </div>
    </footer>
  );
}
