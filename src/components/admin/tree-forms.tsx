"use client";

import { STATUS_NOTE_MAX } from "@/domain/admin";
import type { MonitoringEvent, Tree } from "@/domain/records";
import { TREE_STATUS_INFO, TREE_STATUSES } from "@/domain/tree";
import {
  AdminForm,
  type BoundAction,
  FormResult,
  SelectField,
  DraftCheckbox,
  SubmitButton,
  TextAreaField,
  TextField,
} from "./form";
import { LocationFields } from "./location-fields";

const legend = "mb-4 font-display text-base font-semibold text-ink";
const conditionOptions = TREE_STATUSES.map((s) => ({ value: s, ...TREE_STATUS_INFO[s] }));

/** Registering a tree, or editing a registered tree's details (never its ID or status). */
export function TreeForm({
  action,
  tree,
  projects,
  defaultProjectId,
  today,
}: {
  action: BoundAction;
  tree?: Tree;
  projects: { id: string; name: string }[];
  defaultProjectId?: string;
  today: string;
}) {
  return (
    <AdminForm action={action} label={tree ? "Tree details" : "Register a tree"} className="gap-8">
      {(form) => {
        const { value, error, state } = form;
        return (
          <>
            <FormResult state={state} />
            {tree ? <input type="hidden" name="revision" value={tree.updatedAt} /> : null}
            <fieldset className="flex flex-col gap-5">
              <legend className={legend}>The tree</legend>
              <div className="grid grid-cols-1 gap-5 @lg:grid-cols-2">
                <TextField
                  name="species"
                  label="Species"
                  hint="Scientific name, e.g. Cordia africana"
                  maxLength={80}
                  defaultValue={value("species", tree?.species ?? "")}
                  error={error("species")}
                />
                <TextField
                  name="commonName"
                  label="Common name"
                  required={false}
                  maxLength={60}
                  defaultValue={value("commonName", tree?.commonName ?? "")}
                  error={error("commonName")}
                />
                <TextField
                  name="plantedOn"
                  label="Planting date"
                  type="date"
                  max={today}
                  hint={tree ? "Cannot be after the first recorded visit." : undefined}
                  defaultValue={value("plantedOn", tree?.plantedOn ?? "")}
                  error={error("plantedOn")}
                />
                {tree ? null : (
                  <SelectField
                    name="status"
                    label="Status at registration"
                    options={conditionOptions}
                    defaultValue={value("status", "planted")}
                    error={error("status")}
                  />
                )}
              </div>
              <SelectField
                name="projectId"
                label="Project"
                required={false}
                emptyLabel="Not part of a project"
                options={projects.map((p) => ({ value: p.id, label: p.name }))}
                defaultValue={value("projectId", tree?.projectId ?? defaultProjectId ?? "")}
                error={error("projectId")}
              />
              <TextField
                name="contributorName"
                label="Planted by"
                maxLength={60}
                hint="A person's or group's display name. Never an email address or phone number."
                defaultValue={value("contributorName", tree?.contributorName ?? "")}
                error={error("contributorName")}
              />
            </fieldset>

            <LocationFields form={form} initial={tree} />

            {!tree && <DraftCheckbox defaultChecked={form.value("draft", "") === "on"} />}
            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <SubmitButton pendingLabel={tree ? "Saving" : "Registering"}>
                {tree ? "Save details" : "Register tree"}
              </SubmitButton>
              {tree ? null : (
                <p className="text-sm text-ink-muted">
                  The tree gets a permanent ID, a public profile and a QR code.
                </p>
              )}
            </div>
          </>
        );
      }}
    </AdminForm>
  );
}

/** Recording a new monitoring visit or correcting an existing one. */
export function VisitForm({
  action,
  visit,
  plantedOn,
  today,
  cancelHref,
}: {
  action: BoundAction;
  visit?: MonitoringEvent;
  plantedOn: string;
  today: string;
  cancelHref?: string;
}) {
  return (
    <AdminForm action={action} label={visit ? "Edit visit" : "Record a visit"}>
      {({ value, error, state }) => (
        <>
          <FormResult state={state} />
          <div className="grid grid-cols-1 gap-5 @lg:grid-cols-2">
            <TextField
              name="observedOn"
              label="Visit date"
              type="date"
              min={plantedOn}
              max={today}
              defaultValue={value("observedOn", visit?.observedOn ?? today)}
              error={error("observedOn")}
            />
            <SelectField
              name="condition"
              label="Observed condition"
              placeholder="Choose a condition"
              options={conditionOptions}
              defaultValue={value("condition", visit?.condition ?? "")}
              error={error("condition")}
            />
          </div>
          <TextAreaField
            name="note"
            label="What was observed"
            rows={3}
            maxLength={500}
            hint="Shown on the tree's public profile."
            defaultValue={value("note", visit?.note ?? "")}
            error={error("note")}
          />
          <TextField
            name="recordedBy"
            label="Recorded by"
            maxLength={60}
            hint="Display name of the person or group who made the visit."
            defaultValue={value("recordedBy", visit?.recordedBy ?? "")}
            error={error("recordedBy")}
          />
          <p className="text-[0.8125rem] leading-relaxed text-ink-muted">
            The tree&apos;s status follows the most recent visit or correction. A visit dated before
            either is kept in the history but does not change the status.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton pendingLabel="Saving">
              {visit ? "Save visit" : "Record visit"}
            </SubmitButton>
            {cancelHref ? (
              <a
                href={cancelHref}
                className="text-sm font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline"
              >
                Back to the tree
              </a>
            ) : null}
          </div>
        </>
      )}
    </AdminForm>
  );
}

/** Setting the status directly, when no visit explains the change. The reason is required. */
export function TreeCorrectionForm({ action, tree }: { action: BoundAction; tree: Tree }) {
  return (
    <AdminForm action={action} label="Correct status">
      {({ value, error, state }) => (
        <>
          <FormResult state={state} />
          <input type="hidden" name="revision" value={tree.updatedAt} />
          <SelectField
            name="status"
            label="Correct status"
            placeholder="Choose a status"
            options={conditionOptions.filter((o) => o.value !== tree.status)}
            defaultValue={value("status", "")}
            error={error("status")}
          />
          <TextAreaField
            name="note"
            label="Reason"
            rows={3}
            maxLength={STATUS_NOTE_MAX}
            hint="Required. Shown in the tree's public history, e.g. how the loss was reported."
            defaultValue={value("note", "")}
            error={error("note")}
          />
          <div>
            <SubmitButton pendingLabel="Saving" variant="outline">
              Save correction
            </SubmitButton>
          </div>
        </>
      )}
    </AdminForm>
  );
}
