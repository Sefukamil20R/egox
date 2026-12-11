import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Slot } from "radix-ui";

/**
 * E-GOX buttons: pill-shaped, confident weights, brand colours. Based on the
 * shadcn/ui Button (Radix Slot for `asChild`), restyled to the identity.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-all duration-200 ease-[var(--ease-out-soft)] outline-none active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-progress [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-[var(--ease-out-soft)] [&_svg:not([class*='size-'])]:size-4 motion-safe:hover:[&>svg:last-child:not(:first-child)]:translate-x-0.5",
  {
    variants: {
      variant: {
        default:
          "bg-canopy-900 text-white hover:bg-canopy-700 hover:shadow-[0_6px_18px_-8px_rgb(7_43_35/0.55)] motion-safe:hover:-translate-y-px",
        signal:
          "bg-lime text-canopy-950 hover:bg-white hover:shadow-[0_8px_24px_-10px_rgb(183_243_107/0.75)] motion-safe:hover:-translate-y-px",
        outline: "border border-line-strong bg-white text-ink hover:border-ink",
        secondary: "bg-cloud text-ink hover:bg-cloud-strong",
        ghost: "text-ink hover:bg-cloud",
        onDark: "border border-white/20 text-white hover:border-white/50 hover:bg-white/[0.04]",
        destructive:
          "bg-status-lost text-white hover:bg-status-lost/90 hover:shadow-[0_6px_18px_-8px_rgb(168_40_28/0.55)] motion-safe:hover:-translate-y-px",
        link: "h-auto px-0 text-canopy-600 underline-offset-4 hover:text-canopy-900 hover:underline",
      },
      size: {
        default: "h-11 px-5 text-[0.9375rem]",
        sm: "h-9 px-4 text-sm",
        lg: "h-12 px-6 text-[0.9375rem]",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
