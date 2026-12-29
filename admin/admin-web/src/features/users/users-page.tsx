import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import type { User } from "@/types/api";
import { UserFormModal } from "./user-form-modal";

export function UsersPage() {
  const { user: me, hasRole } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | "new" | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["users", page],
    queryFn: () => api.list<User>(`/admin/users?page=${page}&limit=10`),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      toast.success("User deleted");
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const isSuper = hasRole("SUPER_ADMIN");

  return (
    <>
      <PageHeader
        title="Users"
        description="People who can sign in to this panel."
        breadcrumbs={breadcrumbTrail("/users", "Users")}
        actions={
          <Button onClick={() => setEditing("new")} data-testid="user-new">
            <Plus className="h-4 w-4" /> New user
          </Button>
        }
      />

      <div className="overflow-hidden card">
        {isLoading ? (
          <TableSkeleton cols={4} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last login</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.items.map((u) => (
                    <tr key={u.id} data-testid={`user-row-${u.id}`} data-id={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{u.name}</p>
                        <p className="text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">{u.role.replace("_", " ")}</td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            u.isActive ? "text-green-700" : "text-slate-400"
                          }
                        >
                          {u.isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleString()
                          : "Never"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {(isSuper || u.role !== "SUPER_ADMIN") && (
                            <Button
                              variant="ghost"
                              onClick={() => setEditing(u)}
                              data-testid={`user-edit-${u.id}`}
                              aria-label={`Edit ${u.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                          {isSuper && u.id !== me?.id && (
                            <Button
                              variant="ghost"
                              className="text-red-600"
                              aria-label={`Delete ${u.name}`}
                              data-testid={`user-delete-${u.id}`}
                              disabled={remove.isPending}
                              onClick={() =>
                                confirm(`Delete ${u.name}?`) &&
                                remove.mutate(u.id)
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
            {data && <Pagination meta={data.meta} onPage={setPage} />}
          </>
        )}
      </div>

      <UserFormModal target={editing} onClose={() => setEditing(null)} />
    </>
  );
}
