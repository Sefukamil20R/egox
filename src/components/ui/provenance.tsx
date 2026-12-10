import { formatCoordinates, type LatLng } from "@/domain/geo";
import { cn } from "@/lib/utils";

/** A site's coordinates, in a fixed-width face. */
export function Coordinates({ value, className }: { value: LatLng; className?: string }) {
  return (
    <span className={cn("font-mono text-[0.8125rem] text-ink-soft", className)}>
      {formatCoordinates(value)}
    </span>
  );
}
