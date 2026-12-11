import { CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

/** A one-off confirmation shown after a redirect (e.g. a record was just created). */
export function SuccessNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex animate-fade-in items-start gap-2.5 rounded-xl bg-status-active-soft px-4 py-3 text-sm leading-relaxed text-status-active motion-reduce:animate-none"
    >
      <CheckCircle2
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 motion-safe:animate-[plant_0.45s_cubic-bezier(0.2,0.9,0.3,1.3)_0.1s_both]"
      />
      <p>{children}</p>
    </div>
  );
}
