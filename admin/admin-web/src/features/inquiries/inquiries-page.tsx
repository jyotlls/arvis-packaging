import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, Mail, MailOpen } from "lucide-react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type InquiryStatus = "NEW" | "CONTACTED" | "QUALIFIED" | "CLOSED" | "SPAM";
type DeliveryStatus = "PENDING" | "SUCCESS" | "FAILED";
interface DeliveryResponse {
  recipient: string;
  status: DeliveryStatus;
  response: string;
}

interface Inquiry {
  id: string;
  type: "CONTACT" | "PRODUCT";
  name: string;
  email: string;
  countryCode: string;
  phone: string | null;
  message: string;
  sourcePage: string | null;
  ipAddress: string | null;
  isRead: boolean;
  status: InquiryStatus;
  emailStatus: DeliveryStatus | null;
  emailResponse: DeliveryResponse[] | null;
  smsStatus: DeliveryStatus | null;
  smsResponse: DeliveryResponse[] | null;
  createdAt: string;
  product: { id: string; name: string } | null;
}

const STATUSES: InquiryStatus[] = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CLOSED",
  "SPAM",
];

const deliveryStyles = {
  PENDING: "bg-amber-100 text-amber-900",
  SUCCESS: "bg-green-100 text-green-900",
  FAILED: "bg-red-100 text-red-900",
};

function DeliveryBadge({ status }: { status: DeliveryStatus | null }) {
  return (
    <span className={cn(
      "inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
      status ? deliveryStyles[status] : "bg-slate-100 text-slate-700",
    )}>
      {status ? { PENDING: "Pending", SUCCESS: "Success", FAILED: "Failed" }[status] : "No attempt"}
    </span>
  );
}

function DeliveryDetails({ channel, status, responses }: {
  channel: string;
  status: DeliveryStatus | null;
  responses: DeliveryResponse[] | null;
}) {
  return (
    <section className="min-w-0 space-y-2 rounded-lg border border-slate-200 p-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-medium">{channel}</h4>
        <DeliveryBadge status={status} />
      </div>
      {responses?.length ? (
        <ul className="divide-y divide-slate-200">
          {responses.map(({ recipient, status: recipientStatus, response }) => (
            <li key={recipient} className="space-y-1 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="break-all text-xs font-medium">{recipient}</span>
                <DeliveryBadge status={recipientStatus} />
              </div>
              <p className="max-h-40 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-600">
                {response}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-slate-600">
          {status === "PENDING" ? "Waiting for provider response." : "No provider response recorded."}
        </p>
      )}
    </section>
  );
}

export function InquiriesPage() {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const type = searchParams.get("type") ?? "";
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isRead, setIsRead] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "15" });
  if (type) params.set("type", type);
  if (search.trim()) params.set("search", search.trim());
  if (isRead) params.set("isRead", isRead);
  if (status) params.set("status", status);
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const { data, isLoading, error } = useQuery({
    queryKey: ["inquiries", "list", params.toString()],
    queryFn: () => api.list<Inquiry>(`/admin/inquiries?${params}`),
    refetchInterval: (query) => query.state.data?.items.some(
      (item) => item.emailStatus === "PENDING" || item.smsStatus === "PENDING",
    ) ? 3000 : false,
  });

  // Ticked rows belong to the list that was on screen when they were ticked: changing the page, search or any
  // filter starts a fresh selection, so "Delete selected" can only ever affect rows the admin can see.
  const listKey = params.toString();
  const [sel, setSel] = useState<{ key: string; ids: string[] }>({
    key: "",
    ids: [],
  });
  const selectedIds = sel.key === listKey ? sel.ids : [];
  const pageIds = data?.items.map((i) => i.id) ?? [];
  const allChecked =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
  const someChecked = selectedIds.length > 0 && !allChecked;
  const toggleOne = (id: string) =>
    setSel({
      key: listKey,
      ids: selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    });
  const toggleAll = () =>
    setSel({ key: listKey, ids: allChecked ? [] : pageIds });

  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: ["inquiries"] });
  const patch = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Partial<Pick<Inquiry, "isRead" | "status">>;
    }) => api.patch(`/admin/inquiries/${id}`, body),
    onSuccess: refresh,
    onError: (err) => toast.error(err.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/inquiries/${id}`),
    onSuccess: () => {
      toast.success("Inquiry deleted");
      setOpenId(null);
      refresh();
    },
    onError: (err) => toast.error(err.message),
  });
  const removeSelected = useMutation({
    mutationFn: (ids: string[]) =>
      api.post<{ deleted: number }>("/admin/inquiries/bulk/delete", { ids }),
    onSuccess: ({ deleted }) => {
      toast.success(`${deleted} ${deleted === 1 ? "inquiry" : "inquiries"} deleted`);
      // Deleting everything on the last page would leave an empty page: step back one.
      if (page > 1 && deleted >= pageIds.length) setPage(page - 1);
      setSel({ key: "", ids: [] });
      refresh();
    },
    onError: (err) => toast.error(err.message),
  });

  const open = data?.items.find((i) => i.id === openId);
  const openInquiry = (i: Inquiry) => {
    setOpenId(i.id);
    if (!i.isRead) patch.mutate({ id: i.id, body: { isRead: true } });
  };
  const title =
    type === "CONTACT"
      ? "Contact inquiries"
      : type === "PRODUCT"
        ? "Product inquiries"
        : "All inquiries";

  return (
    <>
      <PageHeader
        title={title}
        description="Messages sent from the website forms. Unread ones are in bold."
        breadcrumbs={breadcrumbTrail(
          "/inquiries",
          "All inquiries",
          type ? title : undefined,
        )}
      />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Input
          className="max-w-xs"
          placeholder="Search name, email, message…"
          data-testid="inquiry-search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          className="w-40"
          aria-label="Type"
          value={type}
          onChange={(e) => {
            setSearchParams(e.target.value ? { type: e.target.value } : {});
            setPage(1);
          }}
        >
          <option value="">All types</option>
          <option value="CONTACT">Contact</option>
          <option value="PRODUCT">Product</option>
        </Select>
        <Select
          className="w-36"
          aria-label="Read state"
          value={isRead}
          onChange={(e) => {
            setIsRead(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Read & unread</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </Select>
        <Select
          className="w-40"
          aria-label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.toLowerCase()}
            </option>
          ))}
        </Select>
        <label className="text-xs text-slate-500">
          From
          <Input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="text-xs text-slate-500">
          To
          <Input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </label>
      </div>

      {hasRole("ADMIN") && selectedIds.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm">
          <span className="font-medium">{selectedIds.length} selected</span>
          <RecordActionButton
            action="delete"
            disabled={removeSelected.isPending}
            onClick={() =>
              confirm(
                `Delete ${selectedIds.length} selected ${selectedIds.length === 1 ? "inquiry" : "inquiries"} permanently? This cannot be undone.`,
              ) && removeSelected.mutate(selectedIds)
            }
          >
            {removeSelected.isPending ? "Deleting…" : "Delete selected"}
          </RecordActionButton>
          <Button
            variant="secondary"
            disabled={removeSelected.isPending}
            onClick={() => setSel({ key: listKey, ids: [] })}
          >
            Clear selection
          </Button>
        </div>
      )}

      <div className="overflow-hidden card">
        {isLoading ? (
          <TableSkeleton cols={8} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : data?.items.length === 0 ? (
          <EmptyState icon={Inbox} title="No inquiries found">
            No inquiries match.
          </EmptyState>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    {hasRole("ADMIN") && (
                      <th className="w-10 px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all inquiries on this page"
                          checked={allChecked}
                          ref={(el) => {
                            if (el) el.indeterminate = someChecked;
                          }}
                          onChange={toggleAll}
                        />
                      </th>
                    )}
                    <th className="w-8 px-3 py-3" />
                    <th className="px-4 py-3">From</th>
                    <th className="px-4 py-3">Message</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Email status</th>
                    <th className="px-4 py-3">SMS status</th>
                    <th className="px-4 py-3">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.items.map((i) => (
                    <tr
                      key={i.id}
                      data-testid={`inquiry-row-${i.id}`}
                      data-id={i.id}
                      onClick={() => openInquiry(i)}
                      className={cn(
                        "cursor-pointer hover:bg-slate-50",
                        !i.isRead && "bg-brand-50/40 font-semibold",
                      )}
                    >
                      {hasRole("ADMIN") && (
                        // Ticking a row must not open the inquiry, so the cell swallows the row's click.
                        <td
                          className="px-3 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select inquiry from ${i.name}`}
                            checked={selectedIds.includes(i.id)}
                            onChange={() => toggleOne(i.id)}
                          />
                        </td>
                      )}
                      <td className="px-3 py-3 text-slate-400">
                        {i.isRead ? (
                          <MailOpen className="h-4 w-4" />
                        ) : (
                          <Mail className="h-4 w-4 text-brand-600" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {i.name}
                        <span className="block text-xs font-normal text-slate-500">
                          {i.email}
                        </span>
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <span className="line-clamp-2 font-normal text-slate-600">
                          {i.message}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-normal">
                        {i.type === "PRODUCT"
                          ? `Product${i.product ? `: ${i.product.name}` : ""}`
                          : "Contact"}
                      </td>
                      <td className="px-4 py-3 font-normal">
                        {i.status.toLowerCase()}
                      </td>
                      <td className="px-4 py-3">
                        <DeliveryBadge status={i.emailStatus} />
                      </td>
                      <td className="px-4 py-3">
                        <DeliveryBadge status={i.smsStatus} />
                      </td>
                      <td className="px-4 py-3 font-normal text-slate-500">
                        {new Date(i.createdAt).toLocaleString()}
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

      <Modal
        open={!!open}
        onClose={() => setOpenId(null)}
        testId="inquiry-modal"
        title={open ? `Inquiry from ${open.name}` : ""}
        wide
      >
        {open && (
          <div className="space-y-4 text-sm">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd>
                  <a
                    className="text-brand-700 hover:underline"
                    href={`mailto:${open.email}`}
                  >
                    {open.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd>
                  {open.phone ? `${open.countryCode} ${open.phone}` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Received</dt>
                <dd>{new Date(open.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Sent from page</dt>
                <dd>{open.sourcePage ?? "—"}</dd>
              </div>
              {open.product && (
                <div>
                  <dt className="text-xs text-slate-500">Product</dt>
                  <dd>{open.product.name}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-slate-500">IP address</dt>
                <dd>{open.ipAddress ?? "—"}</dd>
              </div>
            </dl>
            <div>
              <p className="mb-1 text-xs text-slate-500">Message</p>
              {/* Plain text on purpose: visitor-supplied content is never rendered as HTML. */}
              <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3">
                {open.message}
              </p>
            </div>
            <section className="space-y-2" aria-label="Notification delivery">
              <h3 className="font-semibold">Notification delivery</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <DeliveryDetails channel="Email" status={open.emailStatus} responses={open.emailResponse} />
                <DeliveryDetails channel="SMS" status={open.smsStatus} responses={open.smsResponse} />
              </div>
            </section>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                Status
                <Select
                  className="w-40"
                  value={open.status}
                  onChange={(e) =>
                    patch.mutate({
                      id: open.id,
                      body: { status: e.target.value as InquiryStatus },
                    })
                  }
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.toLowerCase()}
                    </option>
                  ))}
                </Select>
              </label>
              <Button
                variant="secondary"
                data-testid="inquiry-mark-read"
                onClick={() =>
                  patch.mutate({ id: open.id, body: { isRead: !open.isRead } })
                }
              >
                Mark as {open.isRead ? "unread" : "read"}
              </Button>
              <a
                href={`mailto:${open.email}`}
                className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                <Mail className="h-4 w-4" /> Reply
              </a>
              {hasRole("ADMIN") && (
                <RecordActionButton
                  action="delete"
                  className="ml-auto"
                  data-testid="inquiry-delete"
                  disabled={remove.isPending}
                  onClick={() =>
                    confirm("Delete this inquiry permanently?") &&
                    remove.mutate(open.id)
                  }
                />
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
