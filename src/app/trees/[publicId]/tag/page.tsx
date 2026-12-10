import { ArrowLeft, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wordmark } from "@/components/brand/logo";
import { treeHref } from "@/components/trees/links";
import { PrintButton } from "@/components/trees/print-button";
import { formatCalendarDate } from "@/domain/calendar-date";
import { isTreePublicId } from "@/domain/identifiers";
import { getDb } from "@/server/db";
import { QR_INK, treeQr } from "@/server/qr";
import { getTreeProfile } from "@/server/repositories/trees";

export const metadata: Metadata = {
  title: "Identification tag",
  robots: { index: false },
};

/**
 * A tree's identification tag, laid out to print: a large code, the tree ID
 * and the essentials, sized to 105 mm wide (A6) when printed. On screen it sits on a cloud
 * background with print and download controls that are hidden in print.
 */
export default async function TreeTagPage({ params }: PageProps<"/trees/[publicId]/tag">) {
  const { publicId } = await params;
  if (!isTreePublicId(publicId)) notFound();
  const tree = await getTreeProfile(await getDb(), publicId);
  if (!tree) notFound();
  const qr = treeQr(tree.publicId);
  const quiet = 2;
  const box = qr ? qr.size + quiet * 2 : 0;

  const lines = [
    { term: "Planted", value: formatCalendarDate(tree.plantedOn) },
    { term: "Place", value: `${tree.locality}, ${tree.region}` },
    ...(tree.project ? [{ term: "Project", value: tree.project.name }] : []),
    { term: "Planted by", value: tree.contributorName },
  ];

  return (
    <div className="flex-1 bg-cloud py-10 md:py-14 print:bg-white print:py-0">
      <div className="page-container flex flex-col items-center print:max-w-none print:px-0">
        <div className="mb-8 flex w-full max-w-[26rem] flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href={treeHref(tree.publicId)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-canopy-600 hover:text-canopy-900"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to the tree
          </Link>
          <h1 className="sr-only">Identification tag for tree {tree.publicId}</h1>
          {qr && (
            <div className="flex items-center gap-2">
              <a
                href={`/trees/${tree.publicId}/qr?format=png`}
                download={`egox-tree-${tree.publicId}.png`}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-white px-4 text-sm font-semibold text-ink hover:border-ink"
              >
                <Download aria-hidden="true" className="size-4" />
                PNG
                <span className="sr-only"> QR code for {tree.publicId}</span>
              </a>
              <PrintButton className="inline-flex h-10 items-center gap-2 rounded-full bg-canopy-900 px-4 text-sm font-semibold text-white hover:bg-canopy-700" />
            </div>
          )}
        </div>

        <article
          aria-label={`Tag for tree ${tree.publicId}`}
          className="tree-tag w-full max-w-[26rem] overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-float print:max-w-[105mm] print:rounded-none print:border-[0.4mm] print:border-canopy-950 print:shadow-none"
        >
          <header className="flex items-center justify-between bg-canopy-950 px-6 py-4 print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
            <Wordmark tone="dark" />
            <span className="font-mono text-xs text-mint">Tree identity</span>
          </header>
          <div className="px-6 pt-6 pb-7 text-center">
            {qr ? (
              <svg
                viewBox={`${-quiet} ${-quiet} ${box} ${box}`}
                role="img"
                aria-label={`QR code that opens the profile of tree ${tree.publicId}`}
                shapeRendering="crispEdges"
                className="mx-auto block aspect-square w-full max-w-[15rem] print:max-w-[62mm]"
              >
                <rect x={-quiet} y={-quiet} width={box} height={box} fill="#ffffff" />
                <path d={qr.path} fill={QR_INK} />
              </svg>
            ) : (
              <p className="rounded-2xl bg-cloud px-4 py-10 text-sm text-ink-soft">
                The QR code cannot be generated right now.
              </p>
            )}
            <p className="mt-4 font-mono text-2xl font-semibold tracking-[0.08em] text-ink">
              {tree.publicId}
            </p>
            <p className="mt-1 font-display text-xl font-medium text-ink italic">{tree.species}</p>
            {tree.commonName && <p className="text-sm text-ink-soft">{tree.commonName}</p>}
          </div>
          <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2 border-t border-dashed border-line-strong px-6 py-5 text-left text-[0.8125rem]">
            {lines.map(({ term, value }) => (
              <div key={term} className="contents">
                <dt className="text-ink-muted">{term}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          {qr && (
            <p className="border-t border-line px-6 py-3 text-center font-mono text-[0.6875rem] break-all text-ink-muted">
              {qr.url}
            </p>
          )}
        </article>
      </div>
    </div>
  );
}
