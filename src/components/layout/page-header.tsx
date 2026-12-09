import type { ReactNode } from "react";

/** Standard page opening: eyebrow, display title, lede and optional actions or meta. */
export function PageHeader({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-rule">
      <div className="page-container pt-12 pb-10 md:pt-16 md:pb-12">
        <p className="eyebrow text-moss-700">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl font-display text-display-lg text-ink">{title}</h1>
        {lede && <p className="mt-5 max-w-prose text-lede text-ink-soft">{lede}</p>}
        {children && <div className="mt-7">{children}</div>}
      </div>
    </header>
  );
}
