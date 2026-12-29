import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Home, Pencil, Plus, SearchX, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { StatusBadge } from "@/features/resources/cells";
import { api } from "@/lib/api";
import type { PageListItem } from "@/types/cms";

export function PagesListPage() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const params = new URLSearchParams({ page: String(page), limit: "15" });
  if (search.trim()) params.set("search", search.trim());
  if (status) params.set("status", status);

  const { data, isLoading, error } = useQuery({
    queryKey: ["pages", params.toString()],
    queryFn: () => api.list<PageListItem>(`/admin/pages?${params}`),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/pages/${id}`),
    onSuccess: () => {
      toast.success("Page deleted");
      void queryClient.invalidateQueries({ queryKey: ["pages"] });
      void queryClient.invalidateQueries({ queryKey: ["menu"] });
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <>
      <PageHeader
        title="Pages"
        breadcrumbs={breadcrumbTrail("/pages", "Pages")}
        description="Every page of the website. Content is built from blocks you can reorder and edit."
        actions={
          <Button onClick={() => navigate("/pages/new")} data-testid="page-new">
            <Plus className="h-4 w-4" /> New page
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          className="max-w-xs"
          placeholder="Search title or URL…"
          data-testid="page-search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          className="w-44"
          value={status}
          data-testid="page-status-filter"
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by publish state"
        >
          <option value="">All statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </Select>
      </div>

      <div className="overflow-hidden card">
        {isLoading ? (
          <TableSkeleton cols={4} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : data?.items.length === 0 ? (
          <EmptyState
            icon={search || status ? SearchX : FileText}
            title={search || status ? "No matches" : "No pages yet"}
            action={
              search || status
                ? undefined
                : {
                    label: "Create your first page",
                    onClick: () => navigate("/pages/new"),
                  }
            }
          >
            No pages match.
          </EmptyState>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table" data-testid="pages-table">
                <thead>
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">URL</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Updated</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.items.map((p) => (
                    <tr key={p.id} data-testid={`page-row-${p.id}`} data-id={p.id}>
                      <td className="px-4 py-3 font-medium">
                        <Link
                          to={`/pages/${p.id}`}
                          className="hover:text-brand-700"
                        >
                          {p.title}
                        </Link>
                        {p.isHome && (
                          <span className="ml-2 inline-flex items-center gap-1 rounded bg-brand-50 px-1.5 py-0.5 text-xs text-brand-700">
                            <Home className="h-3 w-3" /> Home
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {p.isHome ? "/" : `/${p.slug}`}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            onClick={() => navigate(`/pages/${p.id}`)}
                            data-testid={`page-edit-${p.id}`}
                            aria-label={`Edit ${p.title}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {hasRole("ADMIN") && !p.isHome && (
                            <Button
                              variant="ghost"
                              className="text-red-600"
                              aria-label={`Delete ${p.title}`}
                              data-testid={`page-delete-${p.id}`}
                              disabled={remove.isPending}
                              onClick={() =>
                                confirm(
                                  `Delete "${p.title}"? Menu items linking to it will be dropped.`,
                                ) && remove.mutate(p.id)
                              }
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && <Pagination meta={data.meta} onPage={setPage} testId="pages-pagination" />}
          </>
        )}
      </div>
    </>
  );
}
