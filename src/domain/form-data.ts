/**
 * Turning submitted form fields into the plain objects the Zod schemas expect,
 * and Zod errors back into one message per field.
 */
import type { z } from "zod";

/** Text fields of a form, trimmed. Files are ignored. */
export function formFields(data: FormData): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [key, value] of data.entries()) {
    if (typeof value === "string") fields[key] = value.trim();
  }
  return fields;
}

/** An empty field means "not given". */
export function optionalText(value: string | undefined): string | undefined {
  return value ? value : undefined;
}

/**
 * A numeric field: empty means "not given"; anything unparsable becomes NaN,
 * which the schema rejects with its own message (so "abc" is never read as 0).
 */
export function numberField(value: string | undefined): number | undefined {
  if (!value) return undefined;
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(value) ? Number(value) : Number.NaN;
}

export type FieldErrors = Record<string, string>;

/** The first message for each field path, e.g. `{ latitude: "Latitude must be a number" }`. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    errors[key] ??= issue.message;
  }
  return errors;
}
