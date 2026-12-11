import { ArrowRight, ClipboardPlus, FolderPlus, TreeDeciduous } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { Distribution } from "@/components/admin/distribution";
import { AdminSection } from "@/components/admin/page-header";
import { formatInstant, statusText } from "@/components/admin/status-label";
import { Button } from "@/components/ui/button";
import {
  PROJECT_STATUS_TONE,
  ProjectStatusBadge,
  TREE_STATUS_TONE,
  TreeStatusBadge,
} from "@/components/ui/status-badge";
import { STATUS_CHANGE_SOURCE_INFO } from "@/domain/admin";
import { formatCalendarDate, todayCalendarDate } from "@/domain/calendar-date";
import { PROJECT_STATUS_INFO, PROJECT_STATUSES } from "@/domain/project";
import { TREE_STATUS_INFO, TREE_STATUSES } from "@/domain/tree";
import { ageLabel } from "@/domain/tree-history";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import { loadDashboard, VISIT_DUE_AFTER_DAYS } from "@/server/repositories/dashboard";

export const metadata: Metadata = { title: "Overview" };

const LONG_DATE = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function Figure({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 py-6 md:px-7 md:first:pl-0 md:last:pr-0">
      <dt className="text-sm font-medium text-ink-soft">{label}</dt>
      <dd className="flex flex-col gap-3">
        <span className="font-display text-[2.5rem] leading-none font-semibold tracking-tight text-ink tabular-nums">
          {value}
        </span>
        {children}
      </dd>
    </div>
  );
}

export default async function OverviewPage() {
  await requireAdmin();
  const today = todayCalendarDate();
  const data = await loadDashboard(await getDb(), today);
  const attentionCount =
    data.needsAttention.length + data.visitDue.length + data.pausedProjects.length;

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="admin-container flex flex-col gap-6 pt-8 md:pt-10">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-lime-ink">
                {LONG_DATE.format(new Date(`${today}T00:00:00Z`))}
              </p>
              <h1 className="font-display text-display-md font-semibold text-ink">Overview</h1>
              <p className="max-w-xl text-[0.9375rem] leading-relaxed text-ink-soft">
                {attentionCount > 0
                  ? `${attentionCount} ${attentionCount === 1 ? "record needs" : "records need"} follow-up. Every figure below is counted from the records.`
                  : "Nothing needs follow-up. Every figure below is counted from the records."}
              </p>
            </div>
            <nav aria-label="Quick actions" className="flex flex-wrap gap-2.5">
              <Button asChild>
                <Link href="/admin/trees/new">
                  <TreeDeciduous aria-hidden="true" />
                  Register a tree
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/admin/projects/new">
                  <FolderPlus aria-hidden="true" />
                  New project
                </Link>
              </Button>
            </nav>
          </div>

          <dl className="grid grid-cols-1 divide-y divide-line border-t border-line sm:grid-cols-2 sm:divide-y-0 md:grid-cols-4 md:divide-x">
            <Figure label="Projects" value={String(data.projects.total)}>
              <Distribution
                label="Projects by status"
                items={PROJECT_STATUSES.map((s) => ({
                  key: s,
                  label: PROJECT_STATUS_INFO[s].label,
                  count: data.projects.byStatus[s],
                  tone: PROJECT_STATUS_TONE[s],
                }))}
              />
            </Figure>
            <Figure label="Registered trees" value={String(data.trees.total)}>
              <Distribution
                label="Trees by status"
                items={TREE_STATUSES.map((s) => ({
                  key: s,
                  label: TREE_STATUS_INFO[s].label,
                  count: data.trees.byStatus[s],
                  tone: TREE_STATUS_TONE[s],
                }))}
              />
            </Figure>
            <Figure
              label="Surviving"
              value={data.trees.survival === null ? "–" : `${data.trees.survival}%`}
            >
              <p className="text-[0.8125rem] leading-relaxed text-ink-soft">
                of registered trees are not recorded as lost. {data.trees.species} species across{" "}
                {data.trees.regions} regions.
              </p>
            </Figure>
            <Figure label="Visits, last 90 days" value={String(data.visitsLast90Days)}>
              <p className="text-[0.8125rem] leading-relaxed text-ink-soft">
                {data.visitDue.length === 0
                  ? "Every living tree was visited in the last six months."
                  : `${data.visitDue.length} ${data.visitDue.length === 1 ? "tree has" : "trees have"} not been visited for over six months.`}
              </p>
            </Figure>
          </dl>
        </div>
      </header>

      <div className="admin-container grid grid-cols-1 gap-12 py-10 lg:grid-cols-12 lg:gap-10">
        <AdminSection
          id="attention"
          title="Needs attention"
          description="Trees with a reported problem, trees due a visit and paused projects."
          className="lg:col-span-7"
        >
          {attentionCount === 0 ? (
            <p className="rounded-panel border border-dashed border-line-strong bg-white px-5 py-8 text-center text-sm text-ink-soft">
              Nothing needs follow-up right now.
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-white">
              {data.needsAttention.map((tree) => (
                <AttentionRow
                  key={tree.publicId}
                  href={`/admin/trees/${tree.publicId}#visit`}
                  badge={<TreeStatusBadge status={tree.status} size="sm" />}
                  title={<i>{tree.species}</i>}
                  meta={`${tree.publicId} · ${tree.locality} · last visit ${tree.lastObservedOn ? formatCalendarDate(tree.lastObservedOn) : "none"}`}
                  action="Record a visit"
                />
              ))}
              {data.visitDue.map((tree) => (
                <AttentionRow
                  key={tree.publicId}
                  href={`/admin/trees/${tree.publicId}#visit`}
                  badge={
                    <span className="inline-flex h-6 items-center rounded-full bg-cloud px-2.5 text-xs font-medium text-ink-soft">
                      Visit due
                    </span>
                  }
                  title={<i>{tree.species}</i>}
                  meta={`${tree.publicId} · ${
                    tree.lastObservedOn
                      ? `last visit ${ageLabel(tree.lastObservedOn, today)} ago`
                      : `no visit since planting, ${ageLabel(tree.plantedOn, today)} ago`
                  }`}
                  action="Record a visit"
                />
              ))}
              {data.pausedProjects.map((project) => (
                <AttentionRow
                  key={project.slug}
                  href={`/admin/projects/${project.slug}#status`}
                  badge={<ProjectStatusBadge status={project.status} size="sm" />}
                  title={project.name}
                  meta={`${project.locality}, ${project.region}`}
                  action="Review status"
                />
              ))}
            </ul>
          )}
          <p className="mt-3 text-[0.8125rem] text-ink-muted">
            A tree is due a visit when it has not been observed for {VISIT_DUE_AFTER_DAYS} days.
          </p>
        </AdminSection>

        <AdminSection
          id="recent-visits"
          title="Recent monitoring"
          description="The latest visits, by visit date."
          className="lg:col-span-5"
          action={
            <Link
              href="/admin/trees"
              className="text-sm font-semibold text-canopy-600 underline-offset-4 hover:underline"
            >
              All trees
            </Link>
          }
        >
          <ol className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-white">
            {data.recentVisits.map((item) =>
              item.kind === "visit" ? (
                <li key={`${item.tree.publicId}-${item.at}`}>
                  <Link
                    href={`/admin/trees/${item.tree.publicId}`}
                    className="group row-accent grid grid-cols-[auto_1fr] gap-x-3 px-5 py-4 transition-colors hover:bg-cloud/60"
                  >
                    <ClipboardPlus aria-hidden="true" className="mt-0.5 size-4 text-canopy-600" />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                        <span className="font-semibold text-ink italic group-hover:underline">
                          {item.tree.species}
                        </span>
                        <TreeStatusBadge status={item.condition} size="sm" />
                      </span>
                      <span className="line-clamp-1 text-[0.8125rem] leading-snug text-ink-soft">
                        {item.note}
                      </span>
                      <span className="text-xs text-ink-muted">
                        {formatCalendarDate(item.date)} · {item.recordedBy}
                      </span>
                    </span>
                  </Link>
                </li>
              ) : null,
            )}
          </ol>
        </AdminSection>

        <AdminSection
          id="recent-changes"
          title="Status history"
          description="The latest status changes across all projects and trees."
          className="lg:col-span-12"
        >
          <ol className="grid grid-cols-1 overflow-hidden rounded-panel border border-line bg-white md:grid-cols-2 [&>li]:border-line max-md:[&>li:not(:last-child)]:border-b md:[&>li:nth-child(odd)]:border-r md:[&>li:nth-last-child(n+3)]:border-b">
            {data.recentChanges.map((item) =>
              item.kind === "status" ? (
                <li key={`${item.at}-${item.toStatus}`} className="px-5 py-4 text-sm">
                  <p className="text-ink">
                    <Link
                      href={
                        item.record.type === "project"
                          ? `/admin/projects/${item.record.slug}`
                          : `/admin/trees/${item.record.publicId}`
                      }
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {item.record.type === "project" ? (
                        item.record.name
                      ) : (
                        <i>{item.record.species}</i>
                      )}
                    </Link>{" "}
                    <span className="text-ink-soft">
                      {item.fromStatus
                        ? `${statusText(item.record.type, item.fromStatus)} → ${statusText(item.record.type, item.toStatus)}`
                        : `recorded as ${statusText(item.record.type, item.toStatus)}`}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {STATUS_CHANGE_SOURCE_INFO[item.source].label} · {formatInstant(item.at)}
                  </p>
                  {item.note ? (
                    <p className="mt-1 line-clamp-1 text-[0.8125rem] text-ink-soft">{item.note}</p>
                  ) : null}
                </li>
              ) : null,
            )}
          </ol>
        </AdminSection>
      </div>
    </>
  );
}

function AttentionRow<T extends string>({
  href,
  badge,
  title,
  meta,
  action,
}: {
  href: Route<T>;
  badge: React.ReactNode;
  title: React.ReactNode;
  meta: string;
  action: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group row-accent flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-cloud/60 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
      >
        <span className="flex min-w-0 flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            {badge}
            <span className="font-semibold text-ink">{title}</span>
          </span>
          <span className="text-[0.8125rem] text-ink-muted">{meta}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-canopy-600 group-hover:text-canopy-900">
          {action}
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </span>
      </Link>
    </li>
  );
}
