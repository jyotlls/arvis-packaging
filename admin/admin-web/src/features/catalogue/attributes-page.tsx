import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, SwatchBook } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { FormActionBar } from "@/components/layout/form-action-bar";
import { attributeValuesPath, breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/field";
import { LeaveGuardDialog } from "@/components/ui/leave-guard-dialog";
import { PageSkeleton, TableSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import { useUnsavedGuard } from "@/lib/use-unsaved-guard";

export type AttributeType =
  "SELECT" | "TEXT" | "NUMBER" | "COLOR_SWATCH" | "BOOLEAN";

export interface AttributeValue {
  id?: string;
  value: string;
  colorHex: string | null;
  isActive?: boolean;
  usageCount?: number;
}

export interface Attribute {
  id: string;
  name: string;
  slug: string;
  type: AttributeType;
  unit: string | null;
  isFilterable: boolean;
  isActive: boolean;
  isVariantOption: boolean;
  isRequired: boolean;
  sortOrder: number;
  values: AttributeValue[];
}

const TYPE_LABEL: Record<AttributeType, string> = {
  SELECT: "Choose from a list",
  TEXT: "Free text",
  NUMBER: "Number",
  COLOR_SWATCH: "Colour swatch",
  BOOLEAN: "Yes / no",
};
const EDITABLE_TYPES = ["SELECT", "TEXT", "COLOR_SWATCH"] as const;

export function AttributesPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["attributes"],
    queryFn: () => api.get<Attribute[]>("/admin/attributes"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/attributes/${id}`),
    onSuccess: () => {
      toast.success("Attribute deleted");
      void queryClient.invalidateQueries({ queryKey: ["attributes"] });
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <>
      <PageHeader
        title="Product attributes"
        description="Specification fields such as size, finish or colour. They power product specs, filters and variants."
        breadcrumbs={breadcrumbTrail("/attributes", "Attributes")}
        actions={
          <Button onClick={() => navigate("/attributes/new")}>
            <Plus className="h-4 w-4" /> New attribute
          </Button>
        }
      />
      <div className="card overflow-hidden">
        {isLoading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : data?.length === 0 ? (
          <EmptyState
            icon={SwatchBook}
            title="No attributes"
            action={{
              label: "Create your first attribute",
              onClick: () => navigate("/attributes/new"),
            }}
          >
            No attributes yet.
          </EmptyState>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Values</th>
                  <th className="px-4 py-3">Used for</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <span className="font-medium">{a.name}</span>
                      {a.unit && (
                        <span className="ml-1 text-slate-400">({a.unit})</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {TYPE_LABEL[a.type]}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-slate-500">
                      <span className="line-clamp-1">
                        {a.values.map((v) => v.value).join(", ") || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {[
                        a.isFilterable && "filter",
                        a.isVariantOption && "variants",
                        a.isRequired && "required",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={a.isActive ? "text-green-700" : "text-slate-500"}>
                        {a.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <RecordActionButton
                          action="edit"
                          onClick={() => navigate(`/attributes/${a.id}`)}
                          aria-label={`Edit ${a.name}`}
                        />
                        {hasRole("ADMIN") && (
                          <RecordActionButton
                            action="delete"
                            disabled={remove.isPending}
                            aria-label={`Delete ${a.name}`}
                            onClick={() =>
                              confirm(`Delete "${a.name}"?`) &&
                              remove.mutate(a.id)
                            }
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export function AttributeEditorPage() {
  const { id } = useParams();
  const isNew = id === "new";
  const { data, isLoading, error } = useQuery({
    queryKey: ["attributes", id],
    queryFn: () => api.get<Attribute>(`/admin/attributes/${id}`),
    enabled: !isNew,
  });
  if (!isNew && isLoading) return <PageSkeleton />;
  if (!isNew && error)
    return <p className="text-sm text-red-600">{error.message}</p>;
  return <AttributeForm key={data?.id ?? "new"} attribute={data} />;
}

function AttributeForm({ attribute }: { attribute?: Attribute }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [v, setV] = useState({
    name: attribute?.name ?? "",
    slug: attribute?.slug ?? "",
    type: attribute?.type ?? ("SELECT" as AttributeType),
    unit: attribute?.unit ?? "",
    isFilterable: attribute?.isFilterable ?? false,
    isVariantOption: attribute?.isVariantOption ?? false,
    isRequired: attribute?.isRequired ?? false,
    isActive: attribute?.isActive ?? true,
    sortOrder: String(attribute?.sortOrder ?? 0),
  });
  const [values, setValues] = useState<AttributeValue[]>(
    attribute?.values ?? [],
  );
  const managedSlug = attribute?.slug === "series" || attribute?.slug === "color" ? attribute.slug : undefined;
  const usesValues = !attribute && (v.type === "SELECT" || v.type === "COLOR_SWATCH");

  const [baseline] = useState(() => JSON.stringify([v, values]));
  const dirty = JSON.stringify([v, values]) !== baseline;
  const { blocker, allowNext } = useUnsavedGuard(dirty);

  const save = useMutation({
    mutationFn: () => {
      const { type, sortOrder, ...fields } = v;
      const body = {
        ...fields,
        ...(type !== attribute?.type && { type }),
        sortOrder: Number(sortOrder) || 0,
        ...(!attribute && { isFilterable: true, values: usesValues
          ? values
              .filter((x) => x.value.trim())
              .map((x, i) => ({
                id: x.id,
                value: x.value.trim(),
                colorHex: v.type === "COLOR_SWATCH" ? x.colorHex || null : null,
                sortOrder: i,
              }))
          : [] }),
      };
      return attribute
        ? api.patch(`/admin/attributes/${attribute.id}`, body)
        : api.post("/admin/attributes", body);
    },
    onSuccess: () => {
      toast.success("Attribute saved");
      void queryClient.invalidateQueries({ queryKey: ["attributes"] });
      allowNext();
      navigate("/attributes");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="mx-auto max-w-3xl"
    >
      <FormActionBar
        title={attribute ? `Edit ${attribute.name}` : "New attribute"}
        backTo="/attributes"
        backLabel="Attributes"
        breadcrumbs={breadcrumbTrail(
          "/attributes",
          "Attributes",
          attribute ? "Edit attribute" : "New attribute",
        )}
        dirty={dirty}
        saving={save.isPending}
        saveLabel="Save"
      />
      <div className="card space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name *">
            <Input
              value={v.name}
              onChange={(e) => setV({ ...v, name: e.target.value })}
            />
          </Field>
          <Field label="URL slug (blank = generate)">
            <Input
              value={v.slug}
              readOnly={!!managedSlug}
              onChange={(e) => setV({ ...v, slug: e.target.value })}
            />
          </Field>
          <Field label="Type">
            <Select
              value={v.type === "NUMBER" || v.type === "BOOLEAN" ? "" : v.type}
              onChange={(e) =>
                setV({ ...v, type: e.target.value as AttributeType })
              }
            >
              {(v.type === "NUMBER" || v.type === "BOOLEAN") && (
                <option value="" disabled>Keep existing type</option>
              )}
              {EDITABLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={String(v.isActive)}
              onChange={(event) => setV({ ...v, isActive: event.target.value === "true" })}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </Field>
          <Field label="Unit (mm, kg, GSM…)">
            <Input
              value={v.unit}
              onChange={(e) => setV({ ...v, unit: e.target.value })}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={v.isFilterable}
              onChange={(e) => setV({ ...v, isFilterable: e.target.checked })}
            />{" "}
            Use as a website filter
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={v.isVariantOption}
              onChange={(e) => setV({ ...v, isVariantOption: e.target.checked })}
            />{" "}
            Can define product variants
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={v.isRequired}
              onChange={(e) => setV({ ...v, isRequired: e.target.checked })}
            />{" "}
            Required on active products
          </label>
        </div>

        {attribute && (
          <Button variant="secondary" onClick={() => navigate(attributeValuesPath(attribute.slug))}>
            Manage {managedSlug === "color" ? "colors" : managedSlug === "series" ? "series" : "values"}
          </Button>
        )}
        {usesValues && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Values</h3>
            {values.map((x, i) => (
              <div key={x.id ?? i} className="flex items-center gap-2">
                {v.type === "COLOR_SWATCH" && (
                  <input
                    type="color"
                    aria-label="Colour"
                    className="h-9 w-12 rounded border border-slate-300"
                    value={x.colorHex ?? "#000000"}
                    onChange={(e) =>
                      setValues(
                        values.map((y, j) =>
                          j === i ? { ...y, colorHex: e.target.value } : y,
                        ),
                      )
                    }
                  />
                )}
                <Input
                  value={x.value}
                  placeholder="Value"
                  onChange={(e) =>
                    setValues(
                      values.map((y, j) =>
                        j === i ? { ...y, value: e.target.value } : y,
                      ),
                    )
                  }
                />
                {!!x.usageCount && (
                  <span className="whitespace-nowrap text-xs text-slate-400">
                    used by {x.usageCount}
                  </span>
                )}
                <RecordActionButton
                  action="remove"
                  aria-label="Remove value"
                  disabled={!!x.usageCount}
                  title={
                    x.usageCount
                      ? "In use: remove it from products first"
                      : undefined
                  }
                  onClick={() => setValues(values.filter((_, j) => j !== i))}
                />
              </div>
            ))}
            <Button
              variant="secondary"
              onClick={() =>
                setValues([
                  ...values,
                  {
                    value: "",
                    colorHex: v.type === "COLOR_SWATCH" ? "#000000" : null,
                  },
                ])
              }
            >
              <Plus className="h-4 w-4" /> Add value
            </Button>
          </section>
        )}
      </div>
      <LeaveGuardDialog blocker={blocker} />
    </form>
  );
}
