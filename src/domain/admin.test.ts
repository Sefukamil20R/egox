import { describe, expect, it } from "vitest";
import {
  changedFields,
  loginSchema,
  projectStatusChangeSchema,
  revisionSchema,
  treeCorrectionSchema,
} from "./admin";
import { fieldErrors, formFields, numberField, optionalText } from "./form-data";

describe("status change rules", () => {
  it("makes a note optional for project status changes", () => {
    expect(projectStatusChangeSchema.parse({ status: "paused", note: "" })).toEqual({
      status: "paused",
      note: undefined,
    });
    expect(projectStatusChangeSchema.safeParse({ status: "archived" }).success).toBe(false);
  });

  it("requires a real reason for a manual tree correction", () => {
    expect(treeCorrectionSchema.safeParse({ status: "lost" }).success).toBe(false);
    expect(treeCorrectionSchema.safeParse({ status: "lost", note: "  ok  " }).success).toBe(false);
    expect(treeCorrectionSchema.parse({ status: "lost", note: " Uprooted by flooding " })).toEqual({
      status: "lost",
      note: "Uprooted by flooding",
    });
  });

  it("accepts only ISO timestamps as revision tokens and bounds the passcode", () => {
    expect(revisionSchema.safeParse("2026-12-10T08:00:00.000Z").success).toBe(true);
    expect(revisionSchema.safeParse("yesterday").success).toBe(false);
    expect(loginSchema.safeParse({ passcode: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ passcode: "x".repeat(201) }).success).toBe(false);
  });

  it("lists only the fields that changed", () => {
    const before = { name: "A", summary: "S", startDate: null as string | null };
    expect(
      changedFields(before, { name: "A", summary: "T", startDate: undefined }, [
        "name",
        "summary",
        "startDate",
      ]),
    ).toEqual(["summary"]);
  });
});

describe("form parsing", () => {
  it("trims text and ignores files", () => {
    const data = new FormData();
    data.set("name", "  Entoto  ");
    data.set("file", new Blob(["x"]));
    expect(formFields(data)).toEqual({ name: "Entoto" });
  });

  it("never reads a blank or malformed number as zero", () => {
    expect(numberField("")).toBeUndefined();
    expect(numberField("9.03")).toBe(9.03);
    expect(numberField("-1")).toBe(-1);
    expect(numberField("9,03")).toBeNaN();
    expect(numberField("abc")).toBeNaN();
    expect(optionalText("")).toBeUndefined();
  });

  it("reports the first message per field", () => {
    const result = treeCorrectionSchema.safeParse({ status: "x", note: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(["note", "status"]);
    }
  });
});

describe("history vocabulary", () => {
  it("names edited fields in plain words, counting coordinates once", async () => {
    const { describeEditedFields } = await import("./admin");
    expect(describeEditedFields(["latitude", "longitude"])).toBe("location");
    expect(describeEditedFields(["species", "latitude", "longitude", "plantedOn"])).toBe(
      "species, location and planting date",
    );
    expect(describeEditedFields([])).toBe("details");
  });
});
