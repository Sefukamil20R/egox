import { QrCode } from "lucide-react";
import type { QrMatrix } from "@/server/qr";
import { cn } from "@/lib/utils";

/**
 * A tree's QR tag as it hangs in the field: the code, the tree's public ID and
 * the address it opens. The code is drawn as SVG, so it stays sharp in print.
 */
export function TreeQrTag({
  qr,
  publicId,
  species,
  className,
  size = "md",
  scanning = false,
}: {
  qr: QrMatrix | null;
  publicId: string;
  species?: string;
  className?: string;
  size?: "sm" | "md";
  /** Show a phone camera reading the code: viewfinder, a sweeping line, a match. */
  scanning?: boolean;
}) {
  const quiet = 2;
  const box = qr ? qr.size + quiet * 2 : 0;
  return (
    <figure
      className={cn(
        "relative rounded-[1.5rem] border border-line bg-white p-4 shadow-float",
        size === "sm" ? "w-[11.5rem]" : "w-full max-w-[17rem]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute top-2.5 left-1/2 size-2.5 -translate-x-1/2 rounded-full border border-line-strong bg-cloud"
      />
      {qr ? (
        <div className="relative mt-3">
          <svg
            viewBox={`${-quiet} ${-quiet} ${box} ${box}`}
            role="img"
            aria-label={`QR code that opens the profile of tree ${publicId}`}
            shapeRendering="crispEdges"
            className="block aspect-square w-full"
          >
            <rect x={-quiet} y={-quiet} width={box} height={box} fill="#ffffff" />
            <path d={qr.path} fill="#06231d" />
          </svg>
          {scanning && (
            <div aria-hidden="true" className="qr-scanner pointer-events-none absolute -inset-1.5">
              <span className="qr-corner top-0 left-0 rounded-tl-lg border-t-[3px] border-l-[3px]" />
              <span className="qr-corner top-0 right-0 rounded-tr-lg border-t-[3px] border-r-[3px]" />
              <span className="qr-corner bottom-0 left-0 rounded-bl-lg border-b-[3px] border-l-[3px]" />
              <span className="qr-corner right-0 bottom-0 rounded-br-lg border-r-[3px] border-b-[3px]" />
              <span className="qr-sweep">
                <span className="qr-line" />
              </span>
              <span className="qr-match" />
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl bg-cloud text-center text-xs text-ink-muted">
          <QrCode aria-hidden="true" className="size-6" />
          QR code unavailable
        </div>
      )}
      <figcaption className="mt-3 border-t border-dashed border-line-strong pt-3 text-center">
        <span className="block font-mono text-[0.8125rem] font-medium tracking-wide text-ink">
          {publicId}
        </span>
        {species && (
          <span className="mt-0.5 block truncate text-xs text-ink-muted italic">{species}</span>
        )}
      </figcaption>
      {scanning && qr && (
        <span
          aria-hidden="true"
          className="qr-toast absolute -bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-canopy-900 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-float"
        >
          <span className="flex size-4 items-center justify-center rounded-full bg-lime text-[0.625rem] text-canopy-950">
            ✓
          </span>
          Scanned: opens {publicId}
        </span>
      )}
    </figure>
  );
}
