import { cn } from "@/lib/cn";

/** A grey pulsing block. Pulse, not spin: `main .animate-spin` is reserved as the "still loading" signal. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-slate-200/70", className)}
    />
  );
}

const WIDTHS = ["w-2/3", "w-1/2", "w-3/4", "w-1/3", "w-3/5"];

/** Row-shaped placeholders for tables and lists while their data loads. */
export function TableSkeleton({
  rows = 6,
  cols = 4,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="divide-y divide-slate-100"
    >
      <div className="flex gap-6 bg-slate-50 px-4 py-3.5">
        {Array.from({ length: cols }, (_, c) => (
          <Skeleton key={c} className="h-3 flex-1 bg-slate-200" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-6 px-4 py-4">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton
              key={c}
              className={cn(
                "h-4 flex-1",
                c === 0 ? "max-w-[40%]" : WIDTHS[(r + c) % WIDTHS.length],
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Placeholder for a whole screen (route loading, an editor fetching its record). */
export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="mx-auto max-w-4xl space-y-5"
    >
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <div className="card space-y-4 p-5">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}

export function GridSkeleton({ items = 12 }: { items?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="card grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
    >
      {Array.from({ length: items }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-lg ring-1 ring-slate-200"
        >
          <Skeleton className="aspect-square w-full rounded-none" />
          <Skeleton className="m-2 h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}
