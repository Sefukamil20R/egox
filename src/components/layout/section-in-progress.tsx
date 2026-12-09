import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "./page-header";

/**
 * TEMPORARY (Phase 2 only): an honest placeholder for sections whose phase has
 * not run yet, so navigation never 404s. Each use is replaced by the real page
 * in its phase; none may remain at delivery.
 */
export function SectionInProgress({
  eyebrow,
  title,
  lede,
  phase,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  phase: number;
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} lede={lede} />
      <div className="page-container py-12">
        <Notice tone="info" title={`This section is built in Phase ${phase}`} className="max-w-2xl">
          The navigation, page shell and data model are in place; the interactive experience for
          this section has not been built yet.
        </Notice>
        <Link href="/" className={buttonClasses({ variant: "secondary", className: "mt-8" })}>
          <ArrowLeft aria-hidden="true" />
          Back to home
        </Link>
      </div>
    </>
  );
}
