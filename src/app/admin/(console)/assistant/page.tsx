import { ArrowUpRight, BookOpenText, CircleAlert, FileText, MessageSquareText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader, AdminSection } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import { cn } from "@/lib/utils";
import { loadAssistantStatus } from "@/server/admin/assistant-status";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Climate assistant" };

/** "3 h 20 min" from milliseconds. */
function duration(ms: number) {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

/**
 * Read-only view of the climate assistant: how answers are written, today's
 * use of the free Gemini allowance, and what the knowledge base holds. The key
 * is never shown, and reading this page spends no quota.
 */
export default async function AdminAssistantPage() {
  await requireAdmin();
  const status = await loadAssistantStatus(await getDb());
  const { provider, limits, callsToday, pausedForMs } = status;
  const share = Math.min(1, callsToday / limits.maxPerDay);
  const publications = status.documents.filter((d) => d.kind === "publication");
  const guides = status.documents.filter((d) => d.kind === "note");

  return (
    <>
      <AdminPageHeader
        title="Climate assistant"
        description="How answers are written, how much of today's AI allowance is used, and what the assistant can draw on. Changes to the model or limits are made in the server's environment settings."
        actions={
          <Button asChild variant="outline">
            <Link href="/assistant">
              <MessageSquareText aria-hidden="true" />
              Open the assistant
            </Link>
          </Button>
        }
      />

      <div className="admin-container grid grid-cols-1 gap-12 py-10 lg:grid-cols-12 lg:gap-10">
        <AdminSection id="writing" title="Answer writing" className="lg:col-span-7">
          <div className="rounded-panel border border-line bg-white">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
              <StatusDot tone={provider.configured && !pausedForMs ? "active" : "paused"} />
              <p className="font-semibold text-ink">
                {!provider.configured
                  ? "AI answers are off"
                  : pausedForMs
                    ? "AI answers are paused"
                    : "AI answers are on"}
              </p>
              <p className="text-sm text-ink-muted">
                {provider.configured
                  ? `Gemini writes answers from the retrieved sources, sentence by sentence with citations.`
                  : "Visitors see the closest passages word for word, labelled as not AI-written."}
              </p>
            </div>
            <dl className="grid grid-cols-1 divide-y divide-line text-sm sm:grid-cols-2 sm:divide-y-0">
              <div className="px-5 py-4 sm:border-r sm:border-line">
                <dt className="text-ink-muted">Provider and model</dt>
                <dd className="mt-1 font-medium text-ink">
                  {provider.configured ? (
                    <>
                      Gemini, <span className="font-mono">{provider.model}</span>
                    </>
                  ) : (
                    "Not configured"
                  )}
                </dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-ink-muted">Application caps</dt>
                <dd className="mt-1 font-medium text-ink tabular-nums">
                  {limits.maxPerMinute} a minute, {limits.maxPerDay} a day
                </dd>
              </div>
            </dl>
          </div>

          {!provider.configured && (
            <Callout tone="neutral" title="Why AI answers are off">
              {provider.reason}. Set <code className="font-mono">GEMINI_API_KEY</code> and{" "}
              <code className="font-mono">GEMINI_MODEL</code> on the server to turn them on.
            </Callout>
          )}
          {provider.configured && provider.olderGeneration && (
            <Callout tone="warning" title="This model is from an older Gemini generation">
              Google has retired older models for new users and answers requests to them with an
              error, so visitors get quoted passages instead of answers. Set{" "}
              <code className="font-mono">GEMINI_MODEL</code> to{" "}
              <code className="font-mono">{status.recommendedModel}</code> and redeploy.
            </Callout>
          )}
          {pausedForMs && (
            <Callout tone="warning" title="Paused after a limit from Google">
              Google asked for a pause, so AI answers resume in {duration(pausedForMs)}. Until then
              visitors see quoted passages.
            </Callout>
          )}
        </AdminSection>

        <AdminSection
          id="usage"
          title="Today's allowance"
          description="Gemini calls today, against the daily cap."
          className="lg:col-span-5"
        >
          <div className="rounded-panel border border-line bg-white px-5 py-5">
            <p className="font-display text-display-sm font-semibold text-ink tabular-nums">
              {callsToday}
              <span className="text-base font-normal text-ink-muted"> of {limits.maxPerDay}</span>
            </p>
            <div
              role="meter"
              aria-label="Gemini calls today"
              aria-valuemin={0}
              aria-valuemax={limits.maxPerDay}
              aria-valuenow={callsToday}
              className="mt-4 h-2 overflow-hidden rounded-full bg-cloud"
            >
              <div
                className={cn(
                  "h-full rounded-full",
                  share >= 0.9 ? "bg-status-paused" : "bg-status-active",
                )}
                style={{ width: `${share * 100}%` }}
              />
            </div>
            <p className="mt-3 text-sm text-ink-muted">
              The count resets at midnight Pacific time, in {duration(status.resetsInMs)}. Keep the
              caps below the limits Google AI Studio shows for this project.
            </p>
          </div>
        </AdminSection>

        <AdminSection
          id="knowledge"
          title="Knowledge base"
          description={`${status.records.projects} project records and ${status.records.trees} tree records, read live from the database, plus these documents.`}
          className="lg:col-span-12"
          action={
            <Link
              href="/about#knowledge"
              className="text-sm font-semibold text-canopy-600 hover:text-canopy-900"
            >
              As shown to visitors
            </Link>
          }
        >
          <div className="overflow-hidden rounded-panel border border-line bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Knowledge base documents</caption>
              <thead className="hidden border-b border-line bg-cloud/60 text-[0.8125rem] text-ink-muted md:table-header-group">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Document
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Kind
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Sections
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Read
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...publications, ...guides].map((doc) => (
                  <tr key={doc.id} className="flex flex-col gap-1.5 px-5 py-4 md:table-row md:p-0">
                    <th scope="row" className="font-normal md:px-5 md:py-4">
                      {doc.url ? (
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-ink hover:underline"
                        >
                          {doc.title}
                          <ArrowUpRight aria-hidden="true" className="ml-0.5 inline size-3.5" />
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        <span className="font-semibold text-ink">{doc.title}</span>
                      )}
                      <span className="mt-0.5 block text-[0.8125rem] text-ink-muted">
                        {doc.publisher}
                      </span>
                    </th>
                    <td className="text-[0.8125rem] text-ink-soft md:px-5 md:py-4">
                      <span className="inline-flex items-center gap-1.5">
                        {doc.kind === "publication" ? (
                          <BookOpenText aria-hidden="true" className="size-4 text-canopy-600" />
                        ) : (
                          <FileText aria-hidden="true" className="size-4 text-canopy-600" />
                        )}
                        {doc.kind === "publication" ? "Reviewed publication" : "E-GOX guide"}
                      </span>
                    </td>
                    <td className="text-[0.8125rem] text-ink-soft tabular-nums md:px-5 md:py-4">
                      <span className="md:hidden">Sections: </span>
                      {doc.sections}
                    </td>
                    <td className="text-[0.8125rem] text-ink-muted tabular-nums md:px-5 md:py-4">
                      {doc.accessedAt ? (
                        <>
                          <span className="md:hidden">Read </span>
                          {formatCalendarDate(doc.accessedAt)}
                        </>
                      ) : (
                        "E-GOX's own text"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminSection>
      </div>
    </>
  );
}

function Callout({
  tone,
  title,
  children,
}: {
  tone: "warning" | "neutral";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === "warning" ? "alert" : undefined}
      className={cn(
        "mt-4 flex gap-3 rounded-xl border px-4 py-3.5 text-sm leading-relaxed",
        tone === "warning"
          ? "border-status-paused/25 bg-status-paused-soft text-ink"
          : "border-line bg-white text-ink-soft",
      )}
    >
      <CircleAlert
        aria-hidden="true"
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "warning" ? "text-status-paused" : "text-ink-muted",
        )}
      />
      <div>
        <p className="font-semibold text-ink">{title}</p>
        <p className="mt-0.5">{children}</p>
      </div>
    </div>
  );
}
