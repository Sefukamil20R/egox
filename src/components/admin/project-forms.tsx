"use client";

import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_INFO,
  PROJECT_STATUSES,
  PROJECT_STATUS_INFO,
} from "@/domain/project";
import type { Project } from "@/domain/records";
import { STATUS_NOTE_MAX } from "@/domain/admin";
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

/** Creating a project (with its first status) or editing an existing one's details. */
export function ProjectForm({ action, project }: { action: BoundAction; project?: Project }) {
  return (
    <AdminForm
      action={action}
      label={project ? "Project details" : "New project"}
      className="gap-8"
    >
      {(form) => {
        const { value, error, state } = form;
        return (
          <>
            <FormResult state={state} />
            {project ? <input type="hidden" name="revision" value={project.updatedAt} /> : null}
            <fieldset className="flex flex-col gap-5">
              <legend className="mb-4 font-display text-base font-semibold text-ink">
                About the project
              </legend>
              <TextField
                name="name"
                label="Name"
                maxLength={90}
                defaultValue={value("name", project?.name ?? "")}
                error={error("name")}
                hint={project ? "The web address stays the same if the name changes." : undefined}
              />
              <TextField
                name="summary"
                label="Summary"
                maxLength={200}
                hint="One sentence shown on cards and the map. 20 to 200 characters."
                defaultValue={value("summary", project?.summary ?? "")}
                error={error("summary")}
              />
              <TextAreaField
                name="description"
                label="Description"
                rows={6}
                maxLength={4000}
                hint="Shown on the project page. Separate paragraphs with a blank line."
                defaultValue={value("description", project?.description ?? "")}
                error={error("description")}
              />
              <div className="grid grid-cols-1 gap-5 @lg:grid-cols-2">
                <SelectField
                  name="category"
                  label="Category"
                  placeholder="Choose a category"
                  options={PROJECT_CATEGORIES.map((c) => ({
                    value: c,
                    ...PROJECT_CATEGORY_INFO[c],
                  }))}
                  defaultValue={value("category", project?.category ?? "")}
                  error={error("category")}
                />
                {project ? null : (
                  <SelectField
                    name="status"
                    label="Starting status"
                    options={PROJECT_STATUSES.map((s) => ({ value: s, ...PROJECT_STATUS_INFO[s] }))}
                    defaultValue={value("status", "planned")}
                    error={error("status")}
                  />
                )}
              </div>
            </fieldset>

            <LocationFields form={form} initial={project} />

            <fieldset className="flex flex-col gap-5">
              <legend className="mb-4 font-display text-base font-semibold text-ink">
                Timeline
              </legend>
              <div className="grid grid-cols-1 gap-5 @lg:grid-cols-2">
                <TextField
                  name="startDate"
                  label="Start date"
                  type="date"
                  required={false}
                  defaultValue={value("startDate", project?.startDate ?? "")}
                  error={error("startDate")}
                />
                <TextField
                  name="endDate"
                  label="End date"
                  type="date"
                  required={false}
                  defaultValue={value("endDate", project?.endDate ?? "")}
                  error={error("endDate")}
                />
              </div>
            </fieldset>

            {!project && <DraftCheckbox defaultChecked={value("draft", "") === "on"} />}
            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <SubmitButton pendingLabel={project ? "Saving" : "Creating"}>
                {project ? "Save details" : "Create project"}
              </SubmitButton>
            </div>
          </>
        );
      }}
    </AdminForm>
  );
}

/** Moving a project to another lifecycle stage. Logged with the optional note. */
export function ProjectStatusForm({ action, project }: { action: BoundAction; project: Project }) {
  return (
    <AdminForm action={action} label="Change project status">
      {({ value, error, state }) => (
        <>
          <FormResult state={state} />
          <input type="hidden" name="revision" value={project.updatedAt} />
          <SelectField
            name="status"
            label="New status"
            placeholder="Choose a status"
            options={PROJECT_STATUSES.filter((s) => s !== project.status).map((s) => ({
              value: s,
              ...PROJECT_STATUS_INFO[s],
            }))}
            defaultValue={value("status", "")}
            error={error("status")}
          />
          <TextAreaField
            name="note"
            label="Note"
            required={false}
            rows={3}
            maxLength={STATUS_NOTE_MAX}
            hint="Shown in the project's public history."
            defaultValue={value("note", "")}
            error={error("note")}
          />
          <div>
            <SubmitButton pendingLabel="Updating">Update status</SubmitButton>
          </div>
        </>
      )}
    </AdminForm>
  );
}
