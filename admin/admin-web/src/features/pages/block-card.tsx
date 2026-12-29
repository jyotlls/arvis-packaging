import type { ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

/**
 * The editor's standard content block: a full-width card with a collapse arrow, the block number and name,
 * and optional actions (move, delete) on the right. Used for every page's blocks and for the home page's sections.
 */
export function BlockCard({
  id,
  "data-block-id": dataBlockId,
  n,
  title,
  open,
  onToggle,
  actions,
  children,
}: {
  id?: string;
  "data-block-id"?: string;
  n: number;
  title: string;
  open: boolean;
  onToggle: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} data-testid={`block-card-${dataBlockId ?? id}`} className="card scroll-mt-28">
      <header className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex flex-1 items-center gap-2 text-left text-sm font-medium"
        >
          {open ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
          <span className="text-slate-400">{n}.</span> {title}
        </button>
        {actions}
      </header>
      {open && <div className="p-4">{children}</div>}
    </section>
  );
}

/** "Expand all / Collapse all" for a list of blocks. */
export function ExpandControls({
  onExpand,
  onCollapse,
}: {
  onExpand: () => void;
  onCollapse: () => void;
}) {
  const cls =
    "rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900";
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={cls} onClick={onExpand}>
        Expand all
      </button>
      <span className="text-slate-300" aria-hidden="true">
        |
      </span>
      <button type="button" className={cls} onClick={onCollapse}>
        Collapse all
      </button>
    </div>
  );
}
