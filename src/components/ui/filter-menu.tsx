"use client";

import { Check, ChevronDown, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/**
 * A filter as a dropdown of options with result counts. When a value is chosen
 * the trigger shows it, with a button beside it to remove the filter.
 */
export function FilterMenu({
  label,
  allLabel,
  value,
  onChange,
  options,
  unit = ["project", "projects"],
}: {
  unit?: [singular: string, plural: string];
  label: string;
  allLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; count: number }[];
}) {
  const active = options.find((option) => option.value === value);
  return (
    <div className="flex shrink-0 items-center">
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          className={cn(
            "group/filter inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:ring-offset-2 active:scale-[0.97] data-[state=open]:border-ink",
            active
              ? "rounded-r-none border-canopy-900 bg-canopy-900 pr-3 text-white"
              : "border-line-strong bg-white text-ink hover:border-ink",
          )}
        >
          <span className={cn(active && "sr-only")}>{label}</span>
          {active && (
            <span>
              <span aria-hidden="true" className="text-mint">
                {label}:{" "}
              </span>
              {active.label}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            className="size-4 opacity-70 transition-transform duration-200 ease-[var(--ease-out-soft)] group-data-[state=open]/filter:rotate-180"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={8}
          className="max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] w-64 rounded-2xl border-line p-1.5 shadow-float"
        >
          <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1 kicker font-medium text-ink-muted">
            {label}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
            <MenuOption value="" label={allLabel} selected={value === ""} />
            <DropdownMenuSeparator className="my-1 bg-line" />
            {options.map((option) => (
              <MenuOption
                key={option.value}
                value={option.value}
                label={option.label}
                count={option.count}
                unit={unit}
                selected={value === option.value}
              />
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {active && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={`Remove ${label.toLowerCase()} filter: ${active.label}`}
          className="inline-flex h-11 items-center rounded-r-full border border-l-0 border-canopy-900 bg-canopy-900 pr-3 pl-1.5 text-mint transition-colors hover:text-white"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  );
}

function MenuOption({
  value,
  label,
  count,
  unit,
  selected,
}: {
  value: string;
  label: string;
  count?: number;
  unit?: [string, string];
  selected: boolean;
}) {
  return (
    <DropdownMenuRadioItem
      value={value}
      disabled={count === 0 && !selected}
      className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl py-2 pr-2.5 pl-2.5 text-[0.9375rem] focus:bg-cloud data-[disabled]:opacity-40 [&>span:first-child]:hidden"
    >
      <Check
        aria-hidden="true"
        className={cn("size-4 shrink-0 text-canopy-600", !selected && "invisible")}
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className="font-mono text-xs text-ink-muted">
          {count}
          <span className="sr-only"> {unit && (count === 1 ? unit[0] : unit[1])}</span>
        </span>
      )}
    </DropdownMenuRadioItem>
  );
}
