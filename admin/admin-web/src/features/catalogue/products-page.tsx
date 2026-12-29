import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, Images, PackagePlus, SearchX } from "lucide-react";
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
import { useFeatures } from "@/features/modules/features-context";
import { ActiveDot, Thumb } from "@/features/resources/cells";
import { api } from "@/lib/api";
import { useProductCategoryPath } from "./product-category-fields";
import type { Attribute } from "./attributes-page";

interface ProductRow {
  id: string;
  name: string;
  coverImage: string;
  previewImage: string | null;
  isActive: boolean;
  categories?: { id: string; name: string }[];
  relatedImageCount: number;
  attributeValues?: { attributeId: string; name: string; value: string }[];
}

type ProductSelection = { ids: string[] } | { all: true };
const pageSizes = [50, 100, 200, 300, 400, 500, 1000];
const maxPageSize = 1000;
const categoryFilters = [
  ["Main category", "All main categories"],
  ["Subcategory", "All subcategories"],
  ["Sub-subcategory", "All sub-subcategories"],
];

function ProductAttributeSummary({ values = [] }: { values?: ProductRow["attributeValues"] }) {
  const groups = new Map<string, { name: string; values: string[] }>();
  for (const { attributeId, name, value } of values) {
    if (!value) continue;
    const group = groups.get(attributeId) ?? { name, values: [] };
    group.values.push(value);
    groups.set(attributeId, group);
  }
  if (!groups.size) return <span className="text-slate-400">—</span>;
  return (
    <dl className="space-y-1 text-xs">
      {Array.from(groups, ([id, group]) => (
        <div key={id}>
          <dt className="inline font-medium">{group.name}: </dt>
          <dd className="inline text-slate-600">{group.values.join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProductsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const { enabled } = useFeatures();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizes[0]);
  const [customPageSize, setCustomPageSize] = useState(false);
  const [pageSizeInput, setPageSizeInput] = useState(String(pageSizes[0]));
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const canDelete = hasRole("ADMIN");

  const category = useProductCategoryPath();
  const categoryId = category.path.at(-1);
  const [attributeFilters, setAttributeFilters] = useState<Record<string, string>>({});
  const showAttributes = enabled("attributes");
  const { data: attributes = [] } = useQuery({
    queryKey: ["attributes"],
    queryFn: () => api.get<Attribute[]>("/admin/attributes"),
    enabled: showAttributes,
  });
  const filterAttributes = showAttributes ? attributes
    .filter(({ isActive }) => isActive)
    .map((attribute) => ({ ...attribute, values: attribute.values.filter((value) => value.id && value.isActive !== false) }))
    .filter(({ values }) => values.length > 0) : [];
  const selectedAttributeValues = filterAttributes.flatMap(({ id, values }) =>
    values.some((value) => value.id === attributeFilters[id]) ? [attributeFilters[id]] : [],
  );
  const hasFilters = Boolean(search.trim() || categoryId || isActive || selectedAttributeValues.length);

  const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
  if (search.trim()) params.set("search", search.trim());
  if (categoryId) params.set("categoryId", categoryId);
  if (isActive) params.set("isActive", isActive);
  if (selectedAttributeValues.length) params.set("attributeValues", selectedAttributeValues.join(","));

  const { data, isLoading, error } = useQuery({
    queryKey: ["products", params.toString()],
    queryFn: () => api.list<ProductRow>(`/admin/products?${params}`),
  });

  const remove = useMutation({
    mutationFn: (selection: ProductSelection) =>
      api.post<{ deleted: number; cleanupFailures: number }>(
        "/admin/products/bulk-delete",
        selection,
      ),
    onSuccess: async ({ deleted, cleanupFailures }, selection) => {
      toast.success(deleted === 1 ? "Product deleted" : `${deleted} products deleted`);
      if (cleanupFailures) {
        toast.warning(`Could not finish cleaning up ${cleanupFailures} image(s)`);
      }
      if ("all" in selection) {
        setSelectAll(false);
        setSelected([]);
      } else {
        setSelected((ids) => ids.filter((id) => !selection.ids.includes(id)));
      }
      if ("all" in selection || deleted >= (data?.items.length ?? 0)) setPage(1);
      await queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const changeStatus = useMutation({
    mutationFn: (input: { selection: ProductSelection; isActive: boolean }) =>
      api.put<{ updated: number }>("/admin/products/bulk-status", input),
    onSuccess: async ({ updated }, { isActive: active }) => {
      toast.success(`${updated} products ${active ? "activated" : "deactivated"}`);
      clearSelection();
      if (isActive) setPage(1);
      await queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) => toast.error(err.message),
  });
  const busy = remove.isPending || changeStatus.isPending;
  const selection: ProductSelection = selectAll ? { all: true } : { ids: selected };

  const pageIds = data?.items.map(({ id }) => id) ?? [];
  const selectedOnPage = pageIds.filter((id) => selected.includes(id)).length;
  const pageChecked = selectAll || (pageIds.length > 0 && selectedOnPage === pageIds.length);
  const selectedCount = selectAll ? (data?.meta.total ?? 0) : selected.length;
  const confirmStatusChange = (isActive: boolean) => {
    const action = isActive ? "Activate" : "Deactivate";
    const message = selectAll
      ? `are you sure to ${isActive ? "activate" : "Deactivate"} all products?`
      : `${action} ${selectedCount} selected ${selectedCount === 1 ? "product" : "products"}?`;
    if (confirm(message)) {
      changeStatus.mutate({ selection, isActive });
    }
  };
  const clearSelection = () => {
    setSelected([]);
    setSelectAll(false);
  };
  const applyPageSize = (size: number) => {
    setPageSize(size);
    setPageSizeInput(String(size));
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Products"
        description="Your product catalogue."
        breadcrumbs={breadcrumbTrail("/products", "Products")}
        actions={
          <Button
            className="hover:cursor-pointer motion-safe:animate-[new-product-pulse_1.4s_ease-out_infinite]"
            onClick={() => navigate("/products/new")}
          >
            <PackagePlus className="h-4 w-4" aria-hidden="true" /> New product
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          className="max-w-xs"
          placeholder="Search products…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
            clearSelection();
          }}
        />
        {category.enabled && categoryFilters.map(
          ([label, placeholder], index) => {
            const options = category.levels[index];
            if (index > 0 && !options.length) return null;
            return (
              <Select
                key={label}
                className="w-52"
                aria-label={label}
                disabled={category.isLoading || !!category.error}
                value={category.path[index] ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  const parentPath = category.path.slice(0, index);
                  category.setPath(value ? [...parentPath, value] : parentPath);
                  setPage(1);
                  clearSelection();
                }}
              >
                <option value="">{placeholder}</option>
                {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </Select>
            );
          },
        )}
        {category.enabled && categoryId && (
          <Button
            variant="secondary"
            onClick={() => {
              category.setPath([]);
              setPage(1);
              clearSelection();
            }}
          >
            Clear filter
          </Button>
        )}
        <Select
          className="w-40"
          aria-label="Visibility"
          value={isActive}
          onChange={(e) => {
            setIsActive(e.target.value);
            setPage(1);
            clearSelection();
          }}
        >
          <option value="">Active & hidden</option>
          <option value="true">Active</option>
          <option value="false">Hidden</option>
        </Select>
      </div>

      {filterAttributes.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-3">
          {filterAttributes.map(({ id, name, values }) => (
            <Select
              key={id}
              className="w-52"
              aria-label={`Filter by ${name}`}
              value={values.some((value) => value.id === attributeFilters[id]) ? attributeFilters[id] : ""}
              onChange={(event) => {
                const value = event.target.value;
                setAttributeFilters((previous) => ({ ...previous, [id]: value }));
                setPage(1);
                clearSelection();
              }}
            >
              <option value="">All {name} values</option>
              {values.map(({ id: valueId, value }) => <option key={valueId} value={valueId}>{value}</option>)}
            </Select>
          ))}
          {selectedAttributeValues.length > 0 && (
            <Button variant="secondary" onClick={() => {
              setAttributeFilters({});
              setPage(1);
              clearSelection();
            }}>Clear attribute filters</Button>
          )}
        </div>
      )}

      <form
        className="mb-4 flex flex-wrap items-center gap-2 text-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const size = Number(pageSizeInput);
          if (customPageSize && Number.isInteger(size) && size >= 1 && size <= maxPageSize) {
            applyPageSize(size);
          }
        }}
      >
        <label htmlFor="product-page-size">Rows per page</label>
        <Select
          id="product-page-size"
          className="w-28"
          value={customPageSize ? "custom" : pageSize}
          onChange={(event) => {
            const value = event.target.value;
            setCustomPageSize(value === "custom");
            if (value !== "custom") applyPageSize(Number(value));
          }}
        >
          {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
          <option value="custom">Custom</option>
        </Select>
        {customPageSize && (
          <>
            <Input
              aria-label="Custom rows per page"
              className="w-28"
              type="number"
              min={1}
              max={maxPageSize}
              step={1}
              required
              value={pageSizeInput}
              onChange={(event) => setPageSizeInput(event.target.value)}
            />
            <Button type="submit" variant="secondary">Apply</Button>
          </>
        )}
      </form>

      {canDelete && (selectedCount > 0 || (data?.meta.totalPages ?? 0) > 1) && (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          {!hasFilters && (data?.meta.totalPages ?? 0) > 1 && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectAll}
                disabled={busy}
                onChange={(event) => {
                  setSelectAll(event.target.checked);
                  setSelected([]);
                }}
              />
              Select all {data?.meta.total} products
            </label>
          )}
          {selectedCount > 0 && (
            <>
              <Button variant="secondary" disabled={busy} onClick={() => confirmStatusChange(true)}>
                Activate selected
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => confirmStatusChange(false)}>
                Deactivate selected
              </Button>
              <RecordActionButton
                action="delete"
                disabled={busy}
                onClick={() => {
                  const message = selectAll
                    ? "Delete all products and their unused images?"
                    : `Delete ${selectedCount} selected product(s) and their unused images?`;
                  if (confirm(message)) remove.mutate(selection);
                }}
              >
                Delete selected ({selectedCount})
              </RecordActionButton>
            </>
          )}
        </div>
      )}

      {data && (
        <p role="status" className="mb-3 text-sm font-medium text-slate-700">
          {data.meta.total.toLocaleString()} {data.meta.total === 1 ? "product" : "products"}
          {hasFilters
            ? ` ${data.meta.total === 1 ? "matches" : "match"} the current filters`
            : " in total"}
        </p>
      )}
      <div className="overflow-hidden card">
        {isLoading ? (
          <TableSkeleton cols={6 + Number(canDelete) + Number(category.enabled) + Number(showAttributes)} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : data?.items.length === 0 ? (
          <EmptyState
            icon={hasFilters ? SearchX : Boxes}
            title={
              hasFilters
                ? "No matches"
                : "No products yet"
            }
            action={
              hasFilters
                ? undefined
                : {
                    label: "Add your first product",
                    onClick: () => navigate("/products/new"),
                  }
            }
          >
            No products match.
          </EmptyState>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    {canDelete && (
                      <th className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all products on this page"
                          checked={pageChecked}
                          disabled={busy || selectAll || !pageIds.length}
                          ref={(input) => {
                            if (input) input.indeterminate = !pageChecked && selectedOnPage > 0;
                          }}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setSelected((ids) => [
                              ...ids.filter((id) => !pageIds.includes(id)),
                              ...(checked ? pageIds : []),
                            ]);
                          }}
                        />
                      </th>
                    )}
                    <th className="px-4 py-3">Image</th>
                    <th className="px-4 py-3">Preview image</th>
                    <th className="px-4 py-3">Product name</th>
                    {enabled("categories") && (
                      <th className="px-4 py-3">Category name</th>
                    )}
                    {showAttributes && <th className="px-4 py-3">Attributes</th>}
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Related images</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.items.map((p) => (
                    <tr key={p.id} data-testid={`product-row-${p.id}`} data-id={p.id}>
                      {canDelete && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${p.name}`}
                            checked={selectAll || selected.includes(p.id)}
                            disabled={busy || selectAll}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setSelected((ids) => checked ? [...ids, p.id] : ids.filter((id) => id !== p.id));
                            }}
                          />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <Thumb src={p.coverImage} loading="lazy" />
                      </td>
                      <td className="px-4 py-3">
                        <Thumb src={p.previewImage} alt={`Preview of ${p.name}`} loading="lazy" />
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium">{p.name}</span>
                      </td>
                      {enabled("categories") && (
                        <td className="px-4 py-3 text-slate-500">
                          {p.categories?.map((c) => c.name).join(", ") || "—"}
                        </td>
                      )}
                      {showAttributes && (
                        <td className="px-4 py-3">
                          <ProductAttributeSummary values={p.attributeValues} />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <ActiveDot active={p.isActive} />
                      </td>
                      <td className="px-4 py-3 tabular-nums">{p.relatedImageCount}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <RecordActionButton
                            action="edit"
                            icon={Images}
                            onClick={() => navigate(`/products/${p.id}?edit=images`)}
                          >
                            Edit Main Images
                          </RecordActionButton>
                          <RecordActionButton
                            action="edit"
                            data-testid={`product-edit-${p.id}`}
                            onClick={() => navigate(`/products/${p.id}`)}
                            aria-label={`Edit ${p.name}`}
                          />
                          {canDelete && (
                            <RecordActionButton
                              action="delete"
                              data-testid={`product-delete-${p.id}`}
                              disabled={busy}
                              aria-label={`Delete ${p.name}`}
                              onClick={() =>
                                confirm(`Delete "${p.name}" and its unused images?`) &&
                                remove.mutate({ ids: [p.id] })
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
          </>
        )}
        {data && <Pagination meta={data.meta} onPage={setPage} numbered />}
      </div>
    </>
  );
}
