import { useState, type ReactNode } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GripVertical,
  Inbox,
  Plus,
  SearchX,
  } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import type { Paginated } from "@/types/api";
import { CatalogCategorySelect, type CategoryOption } from "./field-input";
import type { FilterDef, ResourceDef, Row } from "./types";

interface RowViewProps {
  def: ResourceDef;
  row: Row;
  draggable: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
  busy: boolean;
  selection?: { checked: boolean; onChange: () => void };
}

/* dnd-kit hands back ref callbacks and listeners from useSortable; the hooks lint rule mistakes them for ref reads. */
/* eslint-disable react-hooks/refs */
function RowView({
  def,
  row,
  draggable,
  canDelete,
  onEdit,
  onDelete,
  busy,
  selection,
}: RowViewProps) {
  const sortable = useSortable({ id: row.id, disabled: !draggable });
  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
  };

  return (
    <tr
      ref={sortable.setNodeRef}
      data-testid={`resource-row-${row.id}`}
      data-id={row.id}
      style={style}
      className={sortable.isDragging ? "bg-brand-50" : undefined}
    >
      {selection && (
        <td className="w-10 px-3 py-3">
          <input
            type="checkbox"
            aria-label={`Select ${String(row.title ?? def.singular)}`}
            checked={selection.checked}
            disabled={busy}
            onChange={selection.onChange}
          />
        </td>
      )}
      {def.reorderable && (
        <td className="w-8 px-2 py-3">
          {draggable && (
            <button
              type="button"
              aria-label="Drag to reorder"
              className="cursor-grab text-slate-400 hover:text-slate-700"
              {...sortable.attributes}
              {...sortable.listeners}
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
        </td>
      )}
      {def.columns.map((c) => (
        <td key={c.key} className="px-4 py-3">
          {c.render ? c.render(row) : ((row[c.key] as ReactNode) ?? "—")}
        </td>
      ))}
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          <RecordActionButton action="edit" onClick={onEdit} data-testid={`resource-edit-${row.id}`} aria-label="Edit" />
          {canDelete && (
            <RecordActionButton
              action="delete"
              onClick={onDelete}
              disabled={busy}
              data-testid={`resource-delete-${row.id}`}
              aria-label="Delete"
            />
          )}
        </div>
      </td>
    </tr>
  );
}

/* eslint-enable react-hooks/refs */

/** A filter dropdown; its choices are fixed, or loaded from another resource (`optionsFrom`). */
function FilterSelect({
  filter,
  value,
  onChange,
}: {
  filter: FilterDef;
  value: string;
  onChange: (v: string) => void;
}) {
  const from = filter.optionsFrom;
  const { data } = useQuery({
    queryKey: ["relation", from?.path],
    queryFn: () => api.list<Row>(`/admin/${from!.path}?limit=100`),
    staleTime: 30_000,
    enabled: !!from,
  });
  const options = from
    ? (data?.items.map((r) => ({ value: r.id, label: String(r[from.labelKey] ?? "") })) ?? [])
    : filter.options;
  return (
    <Select
      className="w-48"
      aria-label={filter.label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{filter.label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}

export function ResourceListPage({ def }: { def: ResourceDef }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const canDelete = hasRole(...(def.deleteRoles ?? ["ADMIN"]));
  const canBulkDelete = !!def.bulkDelete && canDelete;
  const selectable = canBulkDelete || !!def.bulkStatus;
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<CategoryOption[]>("/admin/categories"),
    enabled: !!def.categoryFilter,
  });

  const filtered = !!search.trim() || Object.values(filters).some(Boolean);
  // Reorderable lists load in one page so the whole order is visible and draggable.
  const params = new URLSearchParams({
    page: String(page),
    limit: def.reorderable ? "100" : "15",
  });
  if (search.trim()) params.set("search", search.trim());
  for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v);

  const { data, isLoading, error } = useQuery({
    queryKey: [def.api, params.toString()],
    queryFn: () => api.list<Row>(`/admin/${def.api}?${params}`),
  });
  const items = data?.items ?? [];
  const selectedRows = items.filter((row) => selected.has(row.id));
  const selectedIds = selectedRows.map((row) => row.id);
  const allSelected = items.length > 0 && selectedIds.length === items.length;
  const byId = new Map(categories?.map((category) => [category.id, category]));
  const withCategory = (row: Row) => {
    const names: string[] = [];
    const visited = new Set<string>();
    let category = typeof row.categoryId === "string" ? byId.get(row.categoryId) : undefined;
    while (category && !visited.has(category.id)) {
      names.unshift(category.name);
      visited.add(category.id);
      category = category.parentId ? byId.get(category.parentId) : undefined;
    }
    return { ...row, mainCategory: names[0], subcategory: names.slice(1).join(" / ") };
  };

  const changePage = (next: number) => {
    setSelected(new Set());
    setPage(next);
  };
  const setFilter = (name: string, value: string) => {
    setFilters((previous) => ({ ...previous, [name]: value }));
    changePage(1);
  };

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: [def.api] });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/${def.api}/${id}`),
    onSuccess: () => {
      toast.success(`${def.singular} deleted`);
      if (items.length === 1 && page > 1) changePage(page - 1);
      invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const removeMany = useMutation({
    mutationFn: ({ ids }: { ids: string[]; pageKey: string }) =>
      api.post<{ count: number }>(`/admin/${def.api}/bulk-delete`, { ids }),
    onSuccess: ({ count }, { ids, pageKey }) => {
      toast.success(`${count} ${def.singular.toLowerCase()}${count === 1 ? "" : "s"} deleted`);
      if (params.toString() === pageKey) {
        const deleted = new Set(ids);
        changePage(page > 1 && items.every((row) => deleted.has(row.id)) ? page - 1 : page);
      }
      invalidate();
    },
    onError: (err) => toast.error(err.message),
  });
  const setStatusMany = useMutation({
    mutationFn: ({ ids, isActive }: { ids: string[]; isActive: boolean }) =>
      api.post<{ count: number }>(`/admin/${def.api}/bulk-status`, { ids, isActive }),
    onSuccess: ({ count }, { ids, isActive }) => {
      const changed = new Set(ids);
      toast.success(`${count} ${def.singular.toLowerCase()}${count === 1 ? "" : "s"} ${isActive ? "activated" : "deactivated"}`);
      if (page > 1 && filters.isActive === String(!isActive) && items.every((row) => changed.has(row.id))) {
        changePage(page - 1);
      } else {
        setSelected((previous) => new Set([...previous].filter((id) => !changed.has(id))));
      }
      invalidate();
    },
    onError: (err) => toast.error(err.message),
  });
  const busy = remove.isPending || removeMany.isPending || setStatusMany.isPending;
  const draggable = !!def.reorderable && !filtered && !busy &&
    (!def.categoryFilter || data?.meta.totalPages === 1);

  const reorder = useMutation({
    mutationFn: (ids: string[]) =>
      api.put(`/admin/${def.api}/reorder`, { ids }),
    onError: (err) => {
      toast.error(err.message);
      invalidate();
    },
  });

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id || !data) return;
    const items = data.items;
    const next = arrayMove(
      items,
      items.findIndex((r) => r.id === active.id),
      items.findIndex((r) => r.id === over.id),
    );
    // Update the cache first so the row does not jump back while the request is in flight.
    queryClient.setQueryData<Paginated<Row>>([def.api, params.toString()], {
      ...data,
      items: next,
    });
    reorder.mutate(next.map((r) => r.id));
  };

  return (
    <>
      <PageHeader
        title={def.title}
        description={def.description}
        breadcrumbs={breadcrumbTrail(def.route, def.title)}
        actions={
          <Button onClick={() => navigate(`/${def.route}/new`)} data-testid="resource-new">
            <Plus className="h-4 w-4" /> New {def.singular.toLowerCase()}
          </Button>
        }
      />

      {(def.searchable || def.filters?.length) && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          {def.searchable && (
            <Input
              className="max-w-xs"
              placeholder="Search…"
              data-testid="resource-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                changePage(1);
              }}
            />
          )}
          {def.filters?.map((f) => (
            <FilterSelect
              key={f.name}
              filter={f}
              value={filters[f.name] ?? ""}
              onChange={(v) => setFilter(f.name, v)}
            />
          ))}
          {def.categoryFilter && (
            <CatalogCategorySelect
              filter
              value={filters.categoryId ?? ""}
              onChange={(value) => setFilter("categoryId", typeof value === "string" ? value : "")}
            />
          )}
          {def.bulkStatus && selectedIds.length > 0 && (
            <>
              <Button
                variant="secondary"
                disabled={busy || !selectedRows.some((row) => row.isActive === false)}
                onClick={() => setStatusMany.mutate({ ids: selectedIds, isActive: true })}
              >
                Activate selected
              </Button>
              <Button
                variant="secondary"
                disabled={busy || !selectedRows.some((row) => row.isActive === true)}
                onClick={() => setStatusMany.mutate({ ids: selectedIds, isActive: false })}
              >
                Deactivate selected
              </Button>
            </>
          )}
          {canBulkDelete && selectedIds.length > 0 && (
            <RecordActionButton
              action="delete"
              disabled={busy}
              onClick={() => {
                if (confirm(`Delete ${selectedIds.length} selected ${def.singular.toLowerCase()}${selectedIds.length === 1 ? "" : "s"}?`)) {
                  removeMany.mutate({ ids: selectedIds, pageKey: params.toString() });
                }
              }}
            >
              Delete selected ({selectedIds.length})
            </RecordActionButton>
          )}
        </div>
      )}

      <div className="overflow-hidden card">
        {isLoading ? (
          <TableSkeleton cols={def.columns.length + 1} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : data?.items.length === 0 ? (
          <EmptyState
            icon={filtered ? SearchX : Inbox}
            title={
              filtered ? "No matches" : `No ${def.title.toLowerCase()} yet`
            }
            action={
              filtered
                ? undefined
                : {
                    label: `Add your first ${def.singular.toLowerCase()}`,
                    onClick: () => navigate(`/${def.route}/new`),
                  }
            }
          >
            {def.emptyText ?? "Nothing here yet."}
          </EmptyState>
        ) : (
          <>
            <div className="table-scroll">
              <DndContext
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <table className="data-table" data-testid="resource-table">
                  <thead>
                    <tr>
                      {selectable && (
                        <th scope="col" className="w-10 px-3 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select all ${def.singular.toLowerCase()}s on this page`}
                            checked={allSelected}
                            disabled={busy}
                            onChange={() => setSelected(new Set(allSelected ? [] : items.map((row) => row.id)))}
                          />
                        </th>
                      )}
                      {def.reorderable && <th className="w-8" />}
                      {def.columns.map((c) => (
                        <th key={c.key} className="px-4 py-3">
                          {c.label}
                        </th>
                      ))}
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <SortableContext
                    items={data?.items.map((r) => r.id) ?? []}
                    strategy={verticalListSortingStrategy}
                  >
                    <tbody className="divide-y divide-slate-100">
                      {data?.items.map((row) => (
                        <RowView
                          key={row.id}
                          def={def}
                          row={def.categoryFilter ? withCategory(row) : row}
                          draggable={draggable}
                          canDelete={canDelete}
                          busy={busy}
                          selection={selectable ? {
                            checked: selected.has(row.id),
                            onChange: () => setSelected((previous) => {
                              const next = new Set(previous);
                              if (next.has(row.id)) next.delete(row.id);
                              else next.add(row.id);
                              return next;
                            }),
                          } : undefined}
                          onEdit={() => navigate(`/${def.route}/${row.id}`)}
                          onDelete={() =>
                            confirm(
                              `Delete this ${def.singular.toLowerCase()}?`,
                            ) && remove.mutate(row.id)
                          }
                        />
                      ))}
                    </tbody>
                  </SortableContext>
                </table>
              </DndContext>
            </div>
            {data && (!def.reorderable || (def.categoryFilter && data.meta.totalPages > 1)) && (
              <Pagination meta={data.meta} onPage={changePage} testId="resource-pagination" />
            )}
          </>
        )}
      </div>
      {def.reorderable && draggable && (data?.items.length ?? 0) > 1 && (
        <p className="mt-2 text-xs text-slate-500">
          Drag the handle to change the display order. It saves automatically.
        </p>
      )}
    </>
  );
}
