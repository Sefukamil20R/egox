/**
 * How a tree's status follows its monitoring visits and manual corrections.
 *
 * The rule: the most recent dated information wins. A visit sets the status
 * only when it is dated on or after both the latest other visit and the
 * latest correction; a manual correction sets it directly and must be
 * explained. Information about the same day is ordered by when it was
 * recorded, so a correction made after a same-day visit stands. A backdated visit is kept in the history but never overwrites
 * newer information. Pure functions over calendar dates (YYYY-MM-DD).
 */
import type { TreeStatus } from "./tree";

/** `recordedAt` (ISO instant) orders entries dated the same day: the later record wins. */
export type StatusVisit = {
  id: string;
  observedOn: string;
  condition: TreeStatus;
  recordedAt?: string;
};
/** `changedOn` is the calendar date (UTC) of the correction; `recordedAt` its instant. */
export type StatusCorrection = { changedOn: string; toStatus: TreeStatus; recordedAt?: string };

/** Sort key: the date the information is about, then when it was recorded. */
const visitKey = (v: StatusVisit) => `${v.observedOn}|${v.recordedAt ?? ""}`;
const correctionKey = (c: StatusCorrection) => `${c.changedOn}|${c.recordedAt ?? ""}`;

export type StatusBasis =
  | { kind: "visit"; date: string; status: TreeStatus }
  | { kind: "correction"; date: string; status: TreeStatus }
  | { kind: "record"; date: null; status: TreeStatus };

/** Latest by date, then by recording time; on a full tie, the one listed last wins. */
function latestVisit(visits: StatusVisit[]): StatusVisit | undefined {
  return visits.reduce<StatusVisit | undefined>(
    (latest, visit) => (!latest || visitKey(visit) >= visitKey(latest) ? visit : latest),
    undefined,
  );
}

function latestCorrection(corrections: StatusCorrection[]): StatusCorrection | undefined {
  return corrections.reduce<StatusCorrection | undefined>(
    (latest, c) => (!latest || correctionKey(c) >= correctionKey(latest) ? c : latest),
    undefined,
  );
}

/** The status a tree should have, and the piece of information it comes from. */
export function deriveTreeStatus(
  recorded: TreeStatus,
  visits: StatusVisit[],
  corrections: StatusCorrection[],
): StatusBasis {
  const visit = latestVisit(visits);
  const correction = latestCorrection(corrections);
  if (visit && (!correction || visitKey(visit) >= correctionKey(correction))) {
    return { kind: "visit", date: visit.observedOn, status: visit.condition };
  }
  if (correction) {
    return { kind: "correction", date: correction.changedOn, status: correction.toStatus };
  }
  return { kind: "record", date: null, status: recorded };
}

export type VisitOutcome =
  | { applied: true; from: TreeStatus; to: TreeStatus }
  | { applied: false; status: TreeStatus; newerBasis: "visit" | "correction"; newerDate: string };

/**
 * What recording (or editing) a visit does to the tree's status. When the
 * visit is older than the latest information, the status stays and the
 * outcome says which newer record kept it, so the interface can say so.
 */
export function visitOutcome(
  visit: StatusVisit,
  state: { recorded: TreeStatus; visits: StatusVisit[]; corrections: StatusCorrection[] },
): VisitOutcome {
  const others = state.visits.filter((v) => v.id !== visit.id);
  const after = deriveTreeStatus(state.recorded, [...others, visit], state.corrections);
  if (
    after.kind === "visit" &&
    after.date === visit.observedOn &&
    after.status === visit.condition
  ) {
    return { applied: true, from: state.recorded, to: visit.condition };
  }
  if (after.kind === "visit" || after.kind === "correction") {
    return {
      applied: false,
      status: after.status,
      newerBasis: after.kind,
      newerDate: after.date,
    };
  }
  return { applied: true, from: state.recorded, to: after.status };
}

/** Why a visit date is not allowed, or null. Visits fall between planting and today. */
export function visitDateProblem(
  observedOn: string,
  plantedOn: string,
  today: string,
): string | null {
  if (observedOn < plantedOn) return "A visit cannot be dated before the tree was planted";
  if (observedOn > today) return "A visit cannot be dated in the future";
  return null;
}

/** Why a planting date is not allowed, or null. It must precede every recorded visit. */
export function plantingDateProblem(
  plantedOn: string,
  firstVisitOn: string | null,
  today: string,
): string | null {
  if (plantedOn > today) return "The planting date cannot be in the future";
  if (firstVisitOn && plantedOn > firstVisitOn) {
    return "The planting date cannot be after the first recorded visit";
  }
  return null;
}
