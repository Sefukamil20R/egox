/**
 * Read models returned by repositories. These are plain, serializable objects
 * that are safe to pass to client components. Calendar dates are `YYYY-MM-DD`
 * strings; instants are ISO-8601 strings.
 */
import type { EthiopiaRegion } from "@/config/ethiopia";
import type { StatusChangeSource } from "./admin";
import type { ProjectCategory, ProjectStatus } from "./project";
import type { TreeCondition, TreeStatus } from "./tree";

export type Project = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  region: EthiopiaRegion;
  locality: string;
  latitude: number;
  longitude: number;
  startDate: string | null;
  endDate: string | null;
  /** False while the record is a draft, visible only in the dashboard. */
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ProjectSummary = Project & { treeCount: number };

export type Tree = {
  id: string;
  publicId: string;
  projectId: string | null;
  species: string;
  commonName: string | null;
  plantedOn: string;
  region: EthiopiaRegion;
  locality: string;
  latitude: number;
  longitude: number;
  contributorName: string;
  status: TreeStatus;
  /** False while the record is a draft, visible only in the dashboard. */
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MonitoringEvent = {
  id: string;
  treeId: string;
  observedOn: string;
  condition: TreeCondition;
  note: string;
  recordedBy: string;
};

export type StatusChange = {
  id: string;
  recordType: "project" | "tree";
  recordId: string;
  fromStatus: string | null;
  toStatus: string;
  changedAt: string;
  note: string | null;
  source: StatusChangeSource;
};

/** An edit to a record's details (not its status): which fields changed, and when. */
export type RecordEdit = {
  id: string;
  recordType: "project" | "tree";
  recordId: string;
  changedAt: string;
  fields: string[];
};

export type TreeWithProject = Tree & {
  project: Pick<Project, "slug" | "name" | "category" | "status"> | null;
};

export type TreeProfile = TreeWithProject & { events: MonitoringEvent[] };

/** A tree as listed in the tree directory, with a summary of its monitoring. */
export type TreeListItem = TreeWithProject & { visitCount: number; lastObservedOn: string | null };

/** A tree as listed in its project's register, with a summary of its monitoring. */
export type ProjectTree = Tree & { visitCount: number; lastObservedOn: string | null };
