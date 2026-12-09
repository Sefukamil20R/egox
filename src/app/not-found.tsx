import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="page-container flex flex-1 flex-col justify-center py-20 md:py-28">
      <LogoMark className="size-12 text-rule-strong" />
      <p className="mt-8 eyebrow text-moss-700">404 · Not found</p>
      <h1 className="mt-4 max-w-2xl font-display text-display-lg">
        There is no record at this address.
      </h1>
      <p className="mt-5 max-w-prose text-lede text-ink-soft">
        The link may be mistyped, or the record may have been renamed. Tree addresses look like{" "}
        <span className="font-mono text-base text-ink">/trees/EGX-T-W4NZ2A</span>.
      </p>
      <div className="mt-9 flex flex-wrap gap-3">
        <Link href="/projects" className={buttonClasses()}>
          Browse projects
          <ArrowRight aria-hidden="true" />
        </Link>
        <Link href="/" className={buttonClasses({ variant: "secondary" })}>
          Go to home
        </Link>
      </div>
    </section>
  );
}
