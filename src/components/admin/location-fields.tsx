"use client";

import { ETHIOPIA_REGIONS } from "@/config/ethiopia";
import { SelectField, TextField } from "./form";

type FormHelpers = {
  value: <T extends string | number | null | undefined>(name: string, fallback: T) => T | string;
  error: (name: string) => string | undefined;
};

/**
 * Region, locality and coordinates. The server checks that the coordinates fall
 * inside the chosen region's boundary; that message appears under the group.
 */
export function LocationFields({
  form,
  initial,
}: {
  form: FormHelpers;
  initial?: { region: string; locality: string; latitude: number; longitude: number };
}) {
  const { value, error } = form;
  const locationError = error("location");
  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="mb-4 text-sm font-semibold tracking-wide text-ink-muted uppercase">
        Location
      </legend>
      <div className="grid grid-cols-1 gap-5 @lg:grid-cols-2">
        <SelectField
          name="region"
          label="Region"
          placeholder="Choose a region"
          options={ETHIOPIA_REGIONS.map((r) => ({ value: r, label: r }))}
          defaultValue={value("region", initial?.region ?? "")}
          error={error("region")}
        />
        <TextField
          name="locality"
          label="Locality"
          hint="Town, woreda or site name."
          maxLength={80}
          defaultValue={value("locality", initial?.locality ?? "")}
          error={error("locality")}
        />
        <TextField
          name="latitude"
          label="Latitude"
          inputMode="decimal"
          hint="Decimal degrees north, e.g. 9.0301"
          defaultValue={value("latitude", initial?.latitude ?? "")}
          error={error("latitude")}
        />
        <TextField
          name="longitude"
          label="Longitude"
          inputMode="decimal"
          hint="Decimal degrees east, e.g. 38.7469"
          defaultValue={value("longitude", initial?.longitude ?? "")}
          error={error("longitude")}
        />
      </div>
      {locationError ? (
        <p
          role="alert"
          className="rounded-xl bg-status-lost-soft px-4 py-3 text-sm text-status-lost"
        >
          {locationError} Check the coordinates or choose the region they are in.
        </p>
      ) : null}
    </fieldset>
  );
}
