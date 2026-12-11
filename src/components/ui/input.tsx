import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Text inputs share one height scale with buttons (44px default, 48px large)
 * and one focus treatment: a canopy border with a soft ring.
 *
 * - `pill` fields search or look something up, and sit beside pill buttons.
 * - `field` fields belong to forms, where squarer corners read as a document.
 * - `muted` is the grey surface used inside filter toolbars.
 */
const inputBase = cva(
  "w-full min-w-0 border text-[0.9375rem] text-ink transition-[border-color,background-color,box-shadow] duration-200 outline-none placeholder:text-ink-muted hover:border-ink-muted focus-visible:border-canopy-600 focus-visible:ring-2 focus-visible:ring-canopy-600/25 aria-[invalid=true]:border-status-lost aria-[invalid=true]:ring-status-lost/15 disabled:bg-cloud disabled:text-ink-muted [&::-webkit-search-cancel-button]:cursor-pointer",
  {
    variants: {
      shape: {
        pill: "rounded-full px-5",
        field: "rounded-xl px-3.5",
      },
      size: {
        default: "h-11",
        lg: "h-12",
      },
      surface: {
        default: "border-line-strong bg-white",
        muted: "border-transparent bg-cloud hover:border-line-strong focus-visible:bg-white",
      },
    },
    defaultVariants: { shape: "pill", size: "default", surface: "default" },
  },
);

export type InputVariants = VariantProps<typeof inputBase>;

/** Classes for an input; extra classes win over the defaults (merged, not appended). */
export function inputVariants({
  className,
  ...variants
}: InputVariants & { className?: string } = {}) {
  return cn(inputBase(variants), className);
}
