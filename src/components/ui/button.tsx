import type { Route } from "next";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary" | "quiet";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.1em] [&_svg]:shrink-0";

const variants: Record<Variant, string> = {
  primary: "bg-moss-700 text-paper-raised hover:bg-moss-800",
  secondary: "border border-control bg-paper-raised text-ink hover:border-ink hover:bg-paper",
  quiet: "text-moss-700 underline-offset-4 hover:text-moss-800 hover:underline",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-4 text-[0.9375rem]",
  lg: "min-h-12 px-5 text-base",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cx(base, variants[variant], variant !== "quiet" && sizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size };

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}

type ButtonLinkProps<T extends string> = {
  href: Route<T>;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

/** A link styled as a button. Navigation is always a link, never a button with onClick. */
export function ButtonLink<T extends string>({
  href,
  variant,
  size,
  className,
  children,
}: ButtonLinkProps<T>) {
  return (
    <Link href={href} className={buttonClasses({ variant, size, className })}>
      {children}
    </Link>
  );
}
