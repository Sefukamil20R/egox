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
}: {
  qr: QrMatrix | null;
  publicId: string;
  species?: string;
  className?: string;
  size?: "sm" | "md";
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
        <svg
          viewBox={`${-quiet} ${-quiet} ${box} ${box}`}
          role="img"
          aria-label={`QR code that opens the profile of tree ${publicId}`}
          shapeRendering="crispEdges"
          className="mt-3 block aspect-square w-full"
        >
          <rect x={-quiet} y={-quiet} width={box} height={box} fill="#ffffff" />
          <path d={qr.path} fill="#06231d" />
        </svg>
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
    </figure>
  );
}
