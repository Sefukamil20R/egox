"use client";

import { Printer } from "lucide-react";

/** Opens the browser's print dialog for the current page. */
export function PrintButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      <Printer aria-hidden="true" className="size-4" />
      Print tag
    </button>
  );
}
