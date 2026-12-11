import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { FOOTER_GROUPS } from "@/config/navigation";

const linkClasses = "text-mint transition-colors hover:text-white";

/** Year shown in the copyright line. Fixed at build time. */
const COPYRIGHT_YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="on-dark mt-auto bg-canopy-950 text-white print:hidden">
      <div className="page-container grid gap-12 pt-16 pb-12 md:grid-cols-12 md:gap-8 md:pt-20">
        <div className="md:col-span-6">
          <Wordmark tone="dark" />
          <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-mint">
            One open record for restoration, agroforestry, clean energy and climate education across
            Ethiopia&rsquo;s regions, from the first seedling in the ground to the latest field
            visit.
          </p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 md:col-span-6">
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <h2 className="kicker text-mint-muted">{group.title}</h2>
              <ul className="mt-4 space-y-3 text-[0.9375rem]">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClasses}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/[0.08]">
        <div className="page-container flex flex-col gap-2 pt-6 pb-24 text-sm text-mint-muted sm:flex-row sm:items-center sm:justify-between sm:pb-6">
          <p>© {COPYRIGHT_YEAR} E-GOX. All rights reserved.</p>
          <p>Ethiopia Green Opportunity Exchange</p>
        </div>
      </div>
    </footer>
  );
}
