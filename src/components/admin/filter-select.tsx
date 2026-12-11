"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL = "__all__";

/** The status filter of a dashboard list; submits with its GET form as `name`. */
export function FilterSelect({
  name,
  label,
  allLabel,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  allLabel: string;
  defaultValue?: string;
  options: readonly { value: string; label: string }[];
}) {
  const [value, setValue] = useState(defaultValue || ALL);
  return (
    <>
      <input type="hidden" name={name} value={value === ALL ? "" : value} />
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger aria-label={label} size="pill">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          <SelectSeparator />
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
