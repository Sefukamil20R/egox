/** Failures a write can report back to the person making it. */

export class RecordNotFoundError extends Error {
  constructor(what: string) {
    super(`${what} was not found`);
    this.name = "RecordNotFoundError";
  }
}

/** The record changed after the form was opened; the save would overwrite that change. */
export class StaleRecordError extends Error {
  constructor() {
    super(
      "This record was changed after you opened it. Reload to see the latest version, then make your change again.",
    );
    this.name = "StaleRecordError";
  }
}

/** A rule that needs the database to check (dates against visits, unchanged status). */
export class RecordRuleError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
    this.name = "RecordRuleError";
  }
}
