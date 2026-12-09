import { cx } from "@/lib/cx";

/**
 * The E-GOX mark: three contour rings around a surveyed point. It echoes the
 * contour lines of the map outline: a place on the land that can be found again.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cx("shrink-0", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <path d="M16 2.5c7.6 0 13.5 5.6 13.5 13.2 0 7.8-6.3 13.8-13.9 13.8C8 29.5 2.5 23.6 2.5 16 2.5 8.6 8.6 2.5 16 2.5Z" />
      <path d="M16.8 7.6c4.6 0 8 3.4 8 7.9 0 4.6-3.6 8.2-8.3 8.2-4.6 0-7.9-3.5-7.9-8 0-4.6 3.6-8.1 8.2-8.1Z" />
      <path d="M17.3 12.1c2.1 0 3.6 1.5 3.6 3.5 0 2.1-1.6 3.7-3.8 3.7-2 0-3.5-1.6-3.5-3.6 0-2.1 1.6-3.6 3.7-3.6Z" />
      <circle cx="17.2" cy="15.6" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Wordmark({ withDescriptor = false }: { withDescriptor?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="size-7 text-moss-700" />
      <span className="text-[1.0625rem] font-bold tracking-[-0.01em] text-ink">E-GOX</span>
      {withDescriptor && (
        <span className="hidden border-l border-rule pl-2.5 text-[0.8125rem] leading-tight text-ink-muted xl:block">
          Ethiopia Green
          <br />
          Opportunity Exchange
        </span>
      )}
    </span>
  );
}
