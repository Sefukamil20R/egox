import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { Route } from "next";
import type { ReactNode } from "react";

/** Title row of a dashboard page: optional way back, title, supporting line, actions. */
export function AdminPageHeader<T extends string>({
  back,
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  back?: { href: Route<T>; label: string };
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-line bg-white">
      <div className="admin-container flex flex-col gap-5 py-7 md:py-9">
        {back ? (
          <Link
            href={back.href}
            className="-ml-1 inline-flex w-fit items-center gap-1 rounded-full pr-2 text-sm font-medium text-ink-soft hover:text-ink"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
            {back.label}
          </Link>
        ) : null}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            {eyebrow ? <div className="text-sm font-medium text-lime-ink">{eyebrow}</div> : null}
            <h1 className="font-display text-display-md font-semibold text-balance text-ink">
              {title}
            </h1>
            {description ? (
              <div className="max-w-2xl text-[0.9375rem] leading-relaxed text-ink-soft">
                {description}
              </div>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2.5 md:shrink-0">{actions}</div> : null}
        </div>
        {children}
      </div>
    </header>
  );
}

/** A titled block of a dashboard page. Plain sections with a heading, not decorative cards. */
export function AdminSection({
  id,
  title,
  description,
  action,
  children,
  className,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={className}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="font-display text-display-sm font-semibold text-ink">
            {title}
          </h2>
          {description ? <div className="text-sm text-ink-muted">{description}</div> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
