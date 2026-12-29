import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { attributeValuesPath, breadcrumbTrail } from "@/components/layout/nav-config";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { Field, Input, Select } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";
import { Modal } from "@/components/ui/modal";
import { ActiveDot, Thumb } from "@/features/resources/cells";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import type { Attribute } from "./attributes-page";

interface Series {
  id: string;
  value: string;
  previewImage: string | null;
  isActive: boolean;
  sortOrder: number;
  colorHex: string | null;
}

type SeriesAction = { ids: string[]; action: "delete" | "activate" | "deactivate" };
export function AttributeValuesPage({ legacySlug }: { legacySlug?: string }) {
  const { slug } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["attributes"],
    queryFn: () => api.get<Attribute[]>("/admin/attributes"),
  });
  const attribute = data?.find((item) => item.slug === (legacySlug ?? slug));
  if (isLoading) return <p role="status">Loading attribute…</p>;
  if (error) return <p role="alert">{error.message}</p>;
  if (!attribute) return <p role="status">This attribute no longer exists.</p>;
  return <AttributeValues key={attribute.id} attribute={attribute} />;
}

function AttributeValues({ attribute }: { attribute: Attribute }) {
  const { slug, name: title, type } = attribute;
  const endpoint = `/admin/attributes/managed/${encodeURIComponent(slug)}`;
  const kind = slug === "series" || slug === "color" ? slug : "value";
  const plural = kind === "series" ? kind : `${kind}s`;
  const swatch = type === "COLOR_SWATCH";
  const queryKey = ["attribute-values", slug];
  const client = useQueryClient();
  const { hasRole } = useAuth();
  const canManage = hasRole("ADMIN");
  const [editing, setEditing] = useState<Series | "new" | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => api.get<Series[]>(endpoint),
  });
  const term = search.trim().toLowerCase();
  const visibleSeries = (data ?? []).filter(({ value }) => value.toLowerCase().includes(term));
  const ids = visibleSeries.map(({ id }) => id);
  const selectedIds = ids.filter((id) => selected.includes(id));
  const allSelected = ids.length > 0 && selectedIds.length === ids.length;
  const change = useMutation({
    mutationFn: async ({ ids, action }: SeriesAction) => {
      if (action === "delete") {
        const { deleted, cleanupFailures } = await api.post<{ deleted: number; cleanupFailures: number }>(`${endpoint}/bulk-delete`, { ids });
        return { count: deleted, cleanupFailures };
      }
      const { updated } = await api.put<{ updated: number }>(`${endpoint}/bulk-status`, {
        ids, isActive: action === "activate",
      });
      return { count: updated, cleanupFailures: 0 };
    },
    onSuccess: async ({ count, cleanupFailures }, { ids, action }) => {
      const outcome = action === "delete" ? "deleted" : action === "activate" ? "activated" : "deactivated";
      toast.success(`${count} ${count === 1 ? kind : plural} ${outcome}`);
      if (cleanupFailures) toast.warning(`Could not remove ${cleanupFailures} preview image(s) from storage`);
      setSelected((previous) => previous.filter((id) => !ids.includes(id)));
      await Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({ queryKey: ["attributes"] }),
      ]);
    },
    onError: (error) => toast.error(error.message),
  });
  const confirmAction = (action: SeriesAction["action"], items: string[], label: string) => {
    const verb = action[0].toUpperCase() + action.slice(1);
    if (confirm(`${verb} ${label}?`)) change.mutate({ ids: items, action });
  };
  const selectionLabel = `${selectedIds.length} selected ${selectedIds.length === 1 ? kind : plural}`;

  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={breadcrumbTrail(attributeValuesPath(slug), title)}
        actions={<Button onClick={() => setEditing("new")}>Add {kind}</Button>}
      />
      <Input
        className="mb-4 max-w-xs"
        type="search"
        aria-label={`Search ${plural} by name`}
        placeholder={`Search ${plural}…`}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setSelected([]);
        }}
      />
      {canManage && selectedIds.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={change.isPending} onClick={() => confirmAction("activate", selectedIds, selectionLabel)}>Activate selected</Button>
          <Button variant="secondary" disabled={change.isPending} onClick={() => confirmAction("deactivate", selectedIds, selectionLabel)}>Deactivate selected</Button>
          <Button variant="danger" disabled={change.isPending} onClick={() => confirmAction("delete", selectedIds, selectionLabel)}>Delete selected ({selectedIds.length})</Button>
        </div>
      )}
      <div className="card table-scroll">
        {isLoading ? (
          <p className="p-4" role="status">Loading {plural}…</p>
        ) : error ? (
          <p className="p-4 text-red-600" role="alert">{error.message}</p>
        ) : visibleSeries.length ? (
          <table className="data-table">
            <thead>
              <tr>
                {canManage && (
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select all visible ${plural}`}
                      checked={allSelected}
                      disabled={change.isPending}
                      ref={(input) => {
                        if (input) input.indeterminate = selectedIds.length > 0 && !allSelected;
                      }}
                      onChange={(event) => setSelected(event.target.checked ? ids : [])}
                    />
                  </th>
                )}
                <th className="px-4 py-3">{title} name</th>
                <th className="px-4 py-3">Preview image</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleSeries.map((series) => (
                <tr key={series.id}>
                  {canManage && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${series.value}`}
                        checked={selectedIds.includes(series.id)}
                        disabled={change.isPending}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setSelected((previous) => checked
                            ? [...previous, series.id]
                            : previous.filter((id) => id !== series.id));
                        }}
                      />
                    </td>
                  )}
                  <td className="px-4 py-3 font-medium">
                    <span className="inline-flex items-center gap-2">
                      {swatch && series.colorHex && (
                        <span aria-hidden="true" className="h-4 w-4 rounded border border-slate-300" style={{ backgroundColor: series.colorHex }} />
                      )}
                      {series.value}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Thumb src={series.previewImage} alt={`Preview of ${series.value}`} />
                  </td>
                  <td className="px-4 py-3"><ActiveDot active={series.isActive} /></td>
                  <td className="px-4 py-3">{series.sortOrder}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <RecordActionButton
                        action="edit"
                        aria-label={`Edit ${series.value}`}
                        onClick={() => setEditing(series)}
                      />
                      {canManage && (
                        <RecordActionButton
                          action="delete"
                          aria-label={`Delete ${series.value}`}
                          disabled={change.isPending}
                          onClick={() => confirmAction("delete", [series.id], `"${series.value}"`)}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="p-4 text-sm text-slate-600">
            {term ? `No ${plural} match your search.` : `No ${plural} yet.`}
          </p>
        )}
      </div>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={`${editing === "new" ? "Add" : "Edit"} ${kind}`}>
        {editing && (
          <SeriesEditor
            key={editing === "new" ? "new" : editing.id}
            series={editing === "new" ? undefined : editing}
            kind={kind}
            title={title}
            swatch={swatch}
            endpoint={endpoint}
            onSaved={() => {
              void client.invalidateQueries({ queryKey });
              void client.invalidateQueries({ queryKey: ["attributes"] });
              setEditing(null);
            }}
          />
        )}
      </Modal>
    </>
  );
}

function SeriesEditor({ series, kind, title, swatch, endpoint, onSaved }: {
  series?: Series;
  kind: string;
  title: string;
  swatch: boolean;
  endpoint: string;
  onSaved: () => void;
}) {
  const [name, setName] = useState(series?.value ?? "");
  const [previewImage, setPreviewImage] = useState(series?.previewImage ?? "");
  const [colorHex, setColorHex] = useState(series?.colorHex ?? "");
  const [isActive, setIsActive] = useState(series?.isActive ?? true);
  const [order, setOrder] = useState(String(series?.sortOrder ?? 0));
  const [uploading, setUploading] = useState(false);
  const save = useMutation({
    mutationFn: () => {
      const body = { name: name.trim(), previewImage, isActive, sortOrder: Number(order), ...(swatch && { colorHex: colorHex || null }) };
      return series
        ? api.patch<Series & { cleanupFailures: number }>(`${endpoint}/${series.id}`, body)
        : api.post<Series>(endpoint, body);
    },
    onSuccess: (result) => {
      toast.success(`${title} ${series ? "updated" : "created"}`);
      if ("cleanupFailures" in result && result.cleanupFailures) {
        toast.warning("Could not remove the old preview image from storage");
      }
      onSaved();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault();
      if (!uploading && !save.isPending && name.trim()) save.mutate();
    }}>
      <fieldset className="space-y-4" disabled={uploading || save.isPending}>
        <Field label={`${title} name`}>
          <Input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        {swatch && (
          <Field label="Color swatch">
            <div className="flex items-center gap-2">
              <Input type="color" aria-label="Choose swatch color" className="w-12" value={/^#[0-9a-f]{6}$/i.test(colorHex) ? colorHex : "#000000"} onChange={(event) => setColorHex(event.target.value)} />
              <Input aria-label="Swatch hex code" pattern="#[0-9A-Fa-f]{6}" placeholder="#000000" value={colorHex} onChange={(event) => setColorHex(event.target.value)} />
            </div>
          </Field>
        )}
        <ImageField label={`${title} preview image`} value={previewImage} onChange={setPreviewImage} onUploading={setUploading} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <Select value={String(isActive)} onChange={(event) => setIsActive(event.target.value === "true")}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </Field>
          <Field label="Order">
            <Input type="number" min={0} max={1000000} step={1} required value={order} onChange={(event) => setOrder(event.target.value)} />
          </Field>
        </div>
      </fieldset>
      <Button type="submit" disabled={uploading || !name.trim()} loading={save.isPending}>Save {kind}</Button>
    </form>
  );
}
