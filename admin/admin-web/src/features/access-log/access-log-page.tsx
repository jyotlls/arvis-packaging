import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

interface LogEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  method: string | null;
  path: string | null;
  statusCode: number | null;
  ip: string | null;
  userAgent: string | null;
  meta: { email?: string } | null;
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
}

export function AccessLogPage() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filters = useQuery({
    queryKey: ["access-log", "filters"],
    queryFn: () =>
      api.get<{ entities: string[]; actions: string[] }>(
        "/admin/access-log/filters",
      ),
  });

  const params = new URLSearchParams({ page: String(page), limit: "25" });
  if (entity) params.set("entity", entity);
  if (action) params.set("action", action);
  if (from) params.set("from", from);
  if (to) params.set("to", `${to}T23:59:59.999Z`);

  const { data, isLoading, error } = useQuery({
    queryKey: ["access-log", params.toString()],
    queryFn: () => api.list<LogEntry>(`/admin/access-log?${params}`),
  });

  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <PageHeader
        title="Access log"
        description="Who signed in and what they changed. Request contents are never stored."
        breadcrumbs={breadcrumbTrail("/access-log", "Access log")}
      />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Select
          className="w-44"
          aria-label="Area"
          value={entity}
          onChange={(e) => reset(setEntity)(e.target.value)}
        >
          <option value="">All areas</option>
          {filters.data?.entities.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </Select>
        <Select
          className="w-44"
          aria-label="Action"
          value={action}
          onChange={(e) => reset(setAction)(e.target.value)}
        >
          <option value="">All actions</option>
          {filters.data?.actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
        <label className="text-xs text-slate-500">
          From
          <Input
            type="date"
            value={from}
            onChange={(e) => reset(setFrom)(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-500">
          To
          <Input
            type="date"
            value={to}
            onChange={(e) => reset(setTo)(e.target.value)}
          />
        </label>
      </div>

      <div className="overflow-hidden card">
        {isLoading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : data?.items.length === 0 ? (
          <EmptyState icon={ScrollText} title="No activity">
            No activity matches.
          </EmptyState>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="px-4 py-3">When</th>
                    <th className="px-4 py-3">Who</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-4 py-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.items.map((l) => (
                    <tr key={l.id} data-testid={`access-log-row-${l.id}`} data-id={l.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {new Date(l.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        {l.user ? (
                          <>
                            {l.user.name}
                            <span className="block text-xs text-slate-500">
                              {l.user.email}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-500">
                            {l.meta?.email ?? "Anonymous"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{l.action}</td>
                      <td className="px-4 py-3">{l.entity}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-xs font-medium",
                            (l.statusCode ?? 0) < 400
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700",
                          )}
                        >
                          {l.statusCode ?? "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {l.ip ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && <Pagination meta={data.meta} onPage={setPage} />}
          </>
        )}
      </div>
    </>
  );
}
