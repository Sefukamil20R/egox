"use client";

import { Eye, EyeOff } from "lucide-react";
import { AdminForm, type BoundAction, FormResult, SubmitButton } from "@/components/admin/form";
import { cn } from "@/lib/utils";

/**
 * Whether a record is on the public site, and the one action that changes it:
 * publish a draft, or return a published record to draft.
 */
export function VisibilityForm({
  action,
  published,
  kind,
  hiddenByProject = false,
}: {
  action: BoundAction;
  published: boolean;
  kind: "project" | "tree";
  /** A published tree in a draft project is still hidden; say why. */
  hiddenByProject?: boolean;
}) {
  const Icon = published ? Eye : EyeOff;
  return (
    <AdminForm action={action} label={`${kind === "project" ? "Project" : "Tree"} visibility`}>
      {({ state }) => (
        <>
          <FormResult state={state} />
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                published && !hiddenByProject
                  ? "bg-status-active-soft text-status-active"
                  : "bg-cloud text-ink-muted",
              )}
            >
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div>
              <p className="font-semibold text-ink">
                {published ? (hiddenByProject ? "Published, but hidden" : "Public") : "Draft"}
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {!published
                  ? `Only the dashboard shows this ${kind}. Publish it when the record is ready.`
                  : hiddenByProject
                    ? "Its project is a draft, so this tree stays off the public site until the project is published."
                    : kind === "project"
                      ? "Shown in the directory, on the map and to the assistant."
                      : "Its profile and tag page are on the public site."}
              </p>
            </div>
          </div>
          <input type="hidden" name="published" value={published ? "false" : "true"} />
          <div>
            <SubmitButton
              pendingLabel={published ? "Moving to draft" : "Publishing"}
              variant={published ? "outline" : "default"}
            >
              {published ? "Move to draft" : `Publish ${kind}`}
            </SubmitButton>
          </div>
        </>
      )}
    </AdminForm>
  );
}
