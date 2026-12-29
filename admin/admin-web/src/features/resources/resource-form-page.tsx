import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { FormActionBar } from "@/components/layout/form-action-bar";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { LeaveGuardDialog } from "@/components/ui/leave-guard-dialog";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useFeatures } from "@/features/modules/features-context";
import { ApiError, api } from "@/lib/api";
import { useUnsavedGuard } from "@/lib/use-unsaved-guard";
import { FieldInput } from "./field-input";
import type { FieldDef, ResourceDef, Row } from "./types";

const WIDE = new Set([
  "richtext",
  "image",
  "file",
  "images",
  "list",
  "textarea",
  "json",
  "multirelation",
]);

/** Turns form state into an API body: numbers parsed, blank numbers omitted. */
function toPayload(fields: FieldDef[], values: Record<string, unknown>) {
  const body: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.type === "number") {
      if (v !== "" && v != null) body[f.name] = Number(v);
      else if (f.required) body[f.name] = undefined;
    } else if (f.type === "list") {
      body[f.name] = (Array.isArray(v) ? (v as string[]) : [])
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (f.type === "multirelation") {
      body[f.name] = Array.isArray(v) ? v : [];
    } else if (f.type === "images") {
      body[f.name] = (Array.isArray(v) ? (v as { url: string }[]) : []).filter(
        (i) => i.url?.trim(),
      );
    } else if (f.type === "datetime") {
      if (v) body[f.name] = v;
    } else {
      body[f.name] = v;
    }
  }
  return body;
}

/** Turns validator jargon into something a person can act on. */
const friendly = (msg: string) =>
  /expected .* received undefined|Invalid input: expected string|expected string to have >=1|Too small: expected string/i.test(
    msg,
  )
    ? "This field is required"
    : msg.replace(/^Invalid input: /i, "");

/** "field.sub: message" -> { field: message } so errors show under the right input. */
const issuesByField = (issues: string[]) => {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const [path, ...rest] = issue.split(": ");
    const key = path.split(".")[0];
    if (rest.length && !(key in out)) out[key] = friendly(rest.join(": "));
  }
  return out;
};

export function ResourceFormPage({ def }: { def: ResourceDef }) {
  const { id } = useParams();
  const isNew = id === "new";
  const { data, isLoading, error } = useQuery({
    queryKey: [def.api, "one", id],
    queryFn: () => api.get<Row>(`/admin/${def.api}/${id}`),
    enabled: !isNew,
  });

  if (!isNew && isLoading) return <PageSkeleton />;
  if (!isNew && error)
    return <p className="text-sm text-red-600">{error.message}</p>;
  return <ResourceForm key={data?.id ?? "new"} def={def} row={data} />;
}

function ResourceForm({ def, row }: { def: ResourceDef; row?: Row }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Kept so "unsaved changes" can be judged by comparing against the starting values.
  const [initial] = useState<Record<string, unknown>>(() => ({
    ...def.defaults,
    ...(row ? { ...row, ...(def.toForm?.(row) ?? {}) } : {}),
  }));
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const { enabled } = useFeatures();
  const fields = def.fields.filter(
    (f) => !(row && f.createOnly) && enabled(f.feature),
  );
  // Blank, null and missing all mean "empty", so typing and then clearing a field is not a change.
  const norm = (v: unknown) => (v == null || v === "" ? "" : JSON.stringify(v));
  const dirty = fields.some(
    (f) => norm(values[f.name]) !== norm(initial[f.name]),
  );
  const { blocker, allowNext } = useUnsavedGuard(dirty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (name: string, value: unknown) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  const save = useMutation({
    mutationFn: () => {
      const body = toPayload(def.fields, values);
      return row
        ? api.patch<Row>(`/admin/${def.api}/${row.id}`, body)
        : api.post<Row>(`/admin/${def.api}`, body);
    },
    onSuccess: () => {
      toast.success(`${def.singular} saved`);
      void queryClient.invalidateQueries({ queryKey: [def.api] });
      void queryClient.invalidateQueries({ queryKey: ["relation"] });
      allowNext();
      navigate(`/${def.route}`);
    },
    onError: (err) => {
      setErrors(err instanceof ApiError ? issuesByField(err.issues) : {});
      toast.error(err.message);
    },
  });

  const isEmpty = (v: unknown) =>
    v == null ||
    (typeof v === "string" && v.trim() === "") ||
    (Array.isArray(v) && v.length === 0);

  const label = row && def.editLabel?.(row);
  const heading = `${row ? "Edit" : "New"} ${def.singular.toLowerCase()}`;

  return (
    <form
      data-testid="resource-form"
      onSubmit={(e) => {
        e.preventDefault();
        // Catch the obvious mistakes here, in plain words, instead of waiting for the server to say no.
        const missing = fields.filter(
          (f) => f.required && f.type !== "switch" && isEmpty(values[f.name]),
        );
        if (missing.length) {
          setErrors(
            Object.fromEntries(
              missing.map((f) => [f.name, `${f.label} is required`]),
            ),
          );
          toast.error(
            `Please fill in: ${missing.map((f) => f.label).join(", ")}`,
          );
          return;
        }
        setErrors({});
        save.mutate();
      }}
      className="mx-auto max-w-4xl"
    >
      <FormActionBar
        title={label ? `${heading} · ${label}` : heading}
        backTo={`/${def.route}`}
        backLabel={def.title}
        breadcrumbs={breadcrumbTrail(
          def.route,
          def.title,
          heading,
        )}
        dirty={dirty}
        saving={save.isPending}
        saveLabel="Save"
      />
      <div className="grid gap-5 card p-5 sm:grid-cols-2">
        {fields.map((f) => (
          <div
            key={f.name}
            data-testid={`resource-field-${f.name}`}
            className={
              WIDE.has(f.type) || !f.half ? "sm:col-span-2" : undefined
            }
          >
            <FieldInput
              field={f}
              value={values[f.name]}
              error={errors[f.name]}
              onChange={(v) => set(f.name, v)}
              setOther={set}
            />
            {f.help && f.type !== "switch" && (
              <p className="mt-1 text-xs text-slate-500">{f.help}</p>
            )}
          </div>
        ))}
      </div>
      <LeaveGuardDialog blocker={blocker} />
    </form>
  );
}
