/**
 * What a dashboard form shows after a submission. `nonce` changes on every
 * response, so the form remounts with the right defaults: the submitted values
 * after an error (nothing typed is lost), the saved record after a success.
 */
import type { FieldErrors } from "@/domain/form-data";

export type AdminFormState =
  | { status: "idle"; nonce: number }
  | { status: "ok"; nonce: number; message: string }
  | {
      status: "error";
      nonce: number;
      message: string;
      errors: FieldErrors;
      values: Record<string, string>;
      stale?: boolean;
    };

export const IDLE_FORM: AdminFormState = { status: "idle", nonce: 0 };
