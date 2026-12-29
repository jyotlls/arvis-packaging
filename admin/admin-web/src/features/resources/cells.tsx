import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { mediaSrc } from "@/lib/media";

const STATUS_STYLE: Record<string, { pill: string; dot: string }> = {
  PUBLISHED: {
    pill: "bg-green-50 text-green-700 ring-green-600/20",
    dot: "bg-green-500",
  },
  DRAFT: {
    pill: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
  },
  SCHEDULED: {
    pill: "bg-sky-50 text-sky-700 ring-sky-600/20",
    dot: "bg-sky-500",
  },
  ARCHIVED: {
    pill: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
  },
};

export function StatusBadge({ status }: { status: unknown }) {
  const s = String(status ?? "");
  const style = STATUS_STYLE[s] ?? {
    pill: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        style.pill,
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", style.dot)}
        aria-hidden="true"
      />
      {s.toLowerCase()}
    </span>
  );
}

export function ActiveDot({ active }: { active: unknown }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-green-700">
      <Check className="h-4 w-4" aria-hidden="true" /> Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-slate-400">
      <X className="h-4 w-4" /> Hidden
    </span>
  );
}

export function Thumb({ src, alt, loading }: {
  src: unknown;
  alt?: string;
  loading?: "lazy" | "eager";
}) {
  return typeof src === "string" && src ? (
    <img
      src={mediaSrc(src)}
      alt={alt ?? ""}
      loading={loading}
      className="h-10 w-14 rounded border border-slate-200 object-cover"
    />
  ) : (
    <span className="flex h-10 w-14 items-center justify-center rounded border border-dashed border-slate-300 text-xs text-slate-300">
      none
    </span>
  );
}

/** Name of the related record (e.g. the album of a gallery image), looked up once and shared via the query cache. */
export function RelationName({ path, labelKey, id }: { path: string; labelKey: string; id: unknown }) {
  const { data } = useQuery({
    queryKey: ["relation", path],
    queryFn: () => api.list<Record<string, unknown> & { id: string }>(`/admin/${path}?limit=100`),
    staleTime: 30_000,
  });
  if (!id) return <span className="text-slate-400">—</span>;
  const row = data?.items.find((r) => r.id === id);
  return <span>{row ? String(row[labelKey] ?? "") : "…"}</span>;
}
