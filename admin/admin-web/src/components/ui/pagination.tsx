import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PageMeta } from "@/types/api";
import { Button } from "./button";

interface PaginationProps {
  meta: PageMeta;
  onPage: (page: number) => void;
  testId?: string;
  numbered?: boolean;
  showSinglePage?: boolean;
}

function visiblePages(page: number, totalPages: number) {
  const nearby = Array.from({ length: 5 }, (_, index) => page + index - 2)
    .filter((number) => number > 1 && number < totalPages);
  return [1, ...nearby, totalPages];
}

export function Pagination({ meta, onPage, testId, numbered = false, showSinglePage = false }: PaginationProps) {
  if (meta.totalPages === 0 || (meta.totalPages === 1 && !showSinglePage)) return null;
  const pages = numbered
    ? meta.totalPages === 1 ? [1] : visiblePages(meta.page, meta.totalPages)
    : [];
  return (
    <nav data-testid={testId} aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
      <span>
        Page {meta.page} of {meta.totalPages} · {meta.total} total
      </span>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {pages.map((number, index) => (
          <div key={number} className="flex items-center gap-2">
            {index > 0 && number - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
            <Button
              variant={number === meta.page ? "primary" : "secondary"}
              aria-label={`Page ${number}`}
              aria-current={number === meta.page ? "page" : undefined}
              onClick={() => onPage(number)}
            >
              {number}
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPage(meta.page + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
