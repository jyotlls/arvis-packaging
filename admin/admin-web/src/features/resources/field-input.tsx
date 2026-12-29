import { Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FileField } from "@/components/ui/file-field";
import { ImageField } from "@/components/ui/image-field";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { api } from "@/lib/api";
import type { FieldDef, Row } from "./types";

interface FieldInputProps {
  field: FieldDef;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
  /** Lets a field write to a sibling (e.g. a file's size). */
  setOther: (name: string, value: unknown) => void;
}

const asString = (v: unknown) =>
  typeof v === "string" ? v : v == null ? "" : String(v);

export interface CategoryOption {
  id: string;
  parentId: string | null;
  name: string;
  sortOrder: number;
}

export function CatalogCategorySelect({
  value,
  error,
  onChange,
  filter = false,
}: Pick<FieldInputProps, "value" | "error" | "onChange"> & { filter?: boolean }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<CategoryOption[]>("/admin/categories"),
  });
  const selected = asString(value);
  const categories = [...(data ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
  const byId = new Map(categories.map((category) => [category.id, category]));
  const visited = new Set<string>();
  let main = byId.get(selected);
  while (main?.parentId && !visited.has(main.id)) {
    visited.add(main.id);
    main = byId.get(main.parentId);
  }
  if (main?.parentId) main = undefined;

  const descendants = (parentId: string, prefix = ""): { id: string; label: string }[] =>
    categories.filter((category) => category.parentId === parentId).flatMap((category) => {
      const label = prefix + category.name;
      return [{ id: category.id, label }, ...descendants(category.id, `${label} / `)];
    });
  const subcategories = main ? descendants(main.id) : [];

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Category" error={error || (isError ? "Categories could not be loaded." : undefined)}>
        <Select
          value={main?.id ?? ""}
          disabled={isLoading || isError}
          onChange={(event) => onChange(event.target.value || null)}
        >
          <option value="">{isLoading ? "Loading categories…" : filter ? "All categories" : "Select a category"}</option>
          {categories.filter((category) => category.parentId === null).map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Subcategory">
        <Select
          value={main && selected !== main.id ? selected : ""}
          disabled={isError || subcategories.length === 0}
          onChange={(event) => onChange(event.target.value || main?.id || null)}
        >
          <option value="">
            {!main ? "Choose a category first" : !subcategories.length ? "No subcategories" : filter ? "All subcategories" : "Select a subcategory"}
          </option>
          {subcategories.map((category) => (
            <option key={category.id} value={category.id}>{category.label}</option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

/** ISO timestamp <-> the value format <input type="datetime-local"> expects. */
const toLocalInput = (iso: unknown) => {
  if (typeof iso !== "string" || !iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function RelationSelect({
  field,
  value,
  onChange,
}: Pick<FieldInputProps, "field" | "value" | "onChange">) {
  const rel = field.relation!;
  const { data } = useQuery({
    queryKey: ["relation", rel.path],
    queryFn: () => api.list<Row>(`/admin/${rel.path}?limit=100`),
    staleTime: 30_000,
  });
  return (
    <Select
      value={asString(value)}
      onChange={(e) => onChange(e.target.value || null)}
    >
      <option value="">— None —</option>
      {data?.items.map((r) => (
        <option key={r.id} value={r.id}>
          {asString(r[rel.labelKey])}
        </option>
      ))}
    </Select>
  );
}

function MultiRelation({
  field,
  value,
  onChange,
}: Pick<FieldInputProps, "field" | "value" | "onChange">) {
  const rel = field.relation!;
  const selected = Array.isArray(value) ? (value as string[]) : [];
  const { data } = useQuery({
    queryKey: ["relation", rel.path],
    queryFn: () => api.list<Row>(`/admin/${rel.path}?limit=100`),
    staleTime: 30_000,
  });
  if (!data?.items.length)
    return (
      <p className="text-sm text-slate-400">Nothing to choose from yet.</p>
    );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {data.items.map((r) => (
        <label key={r.id} className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={selected.includes(r.id)}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? [...selected, r.id]
                  : selected.filter((x) => x !== r.id),
              )
            }
          />
          {asString(r[rel.labelKey])}
        </label>
      ))}
    </div>
  );
}

export function FieldInput({
  field,
  value,
  error,
  onChange,
  setOther,
}: FieldInputProps) {
  const label = field.label + (field.required ? " *" : "");

  switch (field.type) {
    case "catalog-category":
      return <CatalogCategorySelect value={value} error={error} onChange={onChange} />;
    case "richtext":
      return (
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">
            {label}
          </span>
          <RichTextEditor value={asString(value)} onChange={onChange} />
          {error && <span className="block text-xs text-red-600">{error}</span>}
        </div>
      );
    case "image":
      return (
        <>
          <ImageField
            label={label}
            value={asString(value)}
            onChange={onChange}
          />
          {error && <span className="block text-xs text-red-600">{error}</span>}
        </>
      );
    case "file":
      return (
        <>
          <FileField
            label={label}
            value={asString(value)}
            onChange={onChange}
            onSize={
              field.sizeField
                ? (kb) => setOther(field.sizeField!, kb)
                : undefined
            }
          />
          {error && <span className="block text-xs text-red-600">{error}</span>}
        </>
      );
    case "switch":
      return (
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input
            type="checkbox"
            data-testid={`resource-input-${field.name}`}
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
          />
          {field.label}
          {field.help && (
            <span className="text-xs text-slate-400">– {field.help}</span>
          )}
        </label>
      );
    case "list": {
      const items = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">
            {label}
          </span>
          {items.map((item, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={item}
                placeholder={field.placeholder}
                onChange={(e) =>
                  onChange(items.map((x, j) => (j === i ? e.target.value : x)))
                }
              />
              <Button
                variant="ghost"
                aria-label="Remove"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button variant="secondary" onClick={() => onChange([...items, ""])}>
            <Plus className="h-4 w-4" /> Add
          </Button>
          {error && <span className="block text-xs text-red-600">{error}</span>}
        </div>
      );
    }
    case "images": {
      const items = Array.isArray(value)
        ? (value as { url: string; alt?: string }[])
        : [];
      return (
        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-700">
            {label}
          </span>
          {items.map((item, i) => (
            <div
              key={i}
              className="relative space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
            >
              <button
                type="button"
                aria-label="Remove image"
                className="absolute right-2 top-2 text-slate-400 hover:text-red-600"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <ImageField
                label={`Image ${i + 1}`}
                value={item.url}
                onChange={(url) =>
                  onChange(items.map((x, j) => (j === i ? { ...x, url } : x)))
                }
                onAlt={(alt) =>
                  !item.alt &&
                  onChange(items.map((x, j) => (j === i ? { ...x, alt } : x)))
                }
              />
              <Input
                value={item.alt ?? ""}
                placeholder="Alt text"
                onChange={(e) =>
                  onChange(
                    items.map((x, j) =>
                      j === i ? { ...x, alt: e.target.value } : x,
                    ),
                  )
                }
              />
            </div>
          ))}
          <Button
            variant="secondary"
            onClick={() => onChange([...items, { url: "", alt: "" }])}
          >
            <Plus className="h-4 w-4" /> Add image
          </Button>
          {error && <span className="block text-xs text-red-600">{error}</span>}
        </div>
      );
    }
    case "textarea":
      return (
        <Field label={label} error={error}>
          <Textarea
            value={asString(value)}
            data-testid={`resource-input-${field.name}`}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "json":
      return (
        <Field label={label} error={error}>
          <Textarea
            rows={18}
            className="font-mono text-xs"
            data-testid={`resource-input-${field.name}`}
            value={asString(value)}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "number":
      return (
        <Field label={label} error={error}>
          <Input
            type="number"
            data-testid={`resource-input-${field.name}`}
            value={asString(value)}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "datetime":
      return (
        <Field label={label} error={error}>
          <Input
            type="datetime-local"
            data-testid={`resource-input-${field.name}`}
            value={toLocalInput(value)}
            onChange={(e) =>
              onChange(
                e.target.value ? new Date(e.target.value).toISOString() : "",
              )
            }
          />
        </Field>
      );
    case "select":
      return (
        <Field label={label} error={error}>
          <Select
            value={asString(value)}
            data-testid={`resource-input-${field.name}`}
            onChange={(e) => onChange(e.target.value)}
          >
            {!field.required && <option value="">—</option>}
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
      );
    case "multirelation":
      return (
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">
            {label}
          </span>
          <MultiRelation field={field} value={value} onChange={onChange} />
          {error && <span className="block text-xs text-red-600">{error}</span>}
        </div>
      );
    case "relation":
      return (
        <Field label={label} error={error}>
          <RelationSelect field={field} value={value} onChange={onChange} />
        </Field>
      );
    default:
      return (
        <Field label={label} error={error}>
          <Input
            value={asString(value)}
            data-testid={`resource-input-${field.name}`}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
  }
}
