import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AtlasSvg } from "@/components/geo/atlas-svg";
import { SiteChrome } from "@/components/layout/site-chrome";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SiteChrome>
      <section className="page-container grid flex-1 grid-cols-1 items-center gap-12 py-20 md:py-28 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="eyebrow text-lime-ink">404 · Page not found</p>
          <h1 className="mt-4 font-display text-display-xl font-semibold text-ink">
            This page is off the map.
          </h1>
          <p className="mt-6 max-w-md text-lede text-ink-soft">
            The link may be mistyped, or the page may have moved. The project directory is a good
            place to pick up the trail.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/projects">
                Browse projects
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/">Go to home</Link>
            </Button>
          </div>
        </div>
        <div className="hidden lg:col-span-5 lg:col-start-8 lg:block">
          <AtlasSvg tone="light" className="opacity-80" />
        </div>
      </section>
    </SiteChrome>
  );
}
