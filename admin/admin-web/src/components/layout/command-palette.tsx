import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CornerDownLeft, Plus, Search, type LucideIcon } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "@/features/auth/auth-context";
import { useFeatures } from "@/features/modules/features-context";
import { cn } from "@/lib/cn";
import { CREATE_ACTIONS } from "./nav-config";
import { useVisibleNav } from "./use-visible-nav";

interface Command {
  id: string;
  label: string;
  kind: "Go to" | "Create";
  to: string;
  icon: LucideIcon;
  keywords: string;
}

function useCommands(): Command[] {
  const groups = useVisibleNav();
  const { enabled } = useFeatures();
  const { hasRole } = useAuth();
  const go: Command[] = groups.flatMap((g) =>
    g.items.flatMap((item) => [
      {
        id: `go:${item.to}`,
        label: `Go to ${item.label}`,
        kind: "Go to" as const,
        to: item.to,
        icon: item.icon,
        keywords: `${g.label} open ${item.label}`,
      },
      ...(item.children ?? []).map((c) => ({
        id: `go:${c.to}`,
        label: `Go to ${c.label}`,
        kind: "Go to" as const,
        to: c.to,
        icon: item.icon,
        keywords: `${g.label} ${item.label}`,
      })),
    ]),
  );
  const create: Command[] = CREATE_ACTIONS.filter(
    (a) => enabled(a.feature) && (!a.roles || hasRole(...a.roles)),
  ).map((a) => ({
    id: `create:${a.to}`,
    label: a.label,
    kind: "Create" as const,
    to: a.to,
    icon: Plus,
    keywords: a.keywords,
  }));
  return [...go, ...create];
}

const matches = (c: Command, query: string) => {
  const hay = `${c.label} ${c.keywords}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
};

interface PaletteProps {
  open: boolean;
  onClose: () => void;
}

/** Ctrl/Cmd+K launcher. One instance lives in AppLayout; its body only mounts while open so every opening starts fresh. */
export function CommandPalette({ open, onClose }: PaletteProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-label="Command palette"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto mt-[12vh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-xl bg-white p-0 shadow-2xl ring-1 ring-slate-200 backdrop:bg-slate-900/40"
    >
      {open && <PaletteBody onDone={onClose} />}
    </dialog>
  );
}

function PaletteBody({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  const commands = useCommands();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const results = commands.filter((c) => matches(c, query));
  const index = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [index, query]);

  const run = (c: Command | undefined) => {
    if (!c) return;
    onDone();
    navigate(c.to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!results.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((index + step + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(results[index]);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-slate-200 px-4">
        <Search
          className="h-4 w-4 shrink-0 text-slate-400"
          aria-hidden="true"
        />
        <input
          autoFocus
          role="combobox"
          aria-label="Search commands"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-activedescendant={
            results[index] ? `palette-${results[index].id}` : undefined
          }
          autoComplete="off"
          spellCheck={false}
          placeholder="Jump to a screen or create something…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-12 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:block">
          Esc
        </kbd>
      </div>

      <ul
        id="palette-results"
        ref={list}
        role="listbox"
        aria-label="Results"
        className="max-h-80 overflow-y-auto p-2 empty:hidden"
      >
        {results.map((c, i) => (
          <li
            key={c.id}
            id={`palette-${c.id}`}
            role="option"
            aria-selected={i === index}
            onMouseMove={() => i !== index && setActive(i)}
            onClick={() => run(c)}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm",
              i === index ? "bg-brand-50 text-brand-700" : "text-slate-700",
            )}
          >
            <c.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 truncate">{c.label}</span>
            <span
              className={cn(
                "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                c.kind === "Create"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-500",
              )}
            >
              {c.kind}
            </span>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p
          role="status"
          className="px-4 py-10 text-center text-sm text-slate-500"
        >
          No results for “{query}”
        </p>
      )}

      <div className="flex items-center gap-4 border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
        <span className="flex items-center gap-1">
          <kbd className="rounded border border-slate-200 bg-white px-1">↑</kbd>
          <kbd className="rounded border border-slate-200 bg-white px-1">
            ↓
          </kbd>{" "}
          navigate
        </span>
        <span className="flex items-center gap-1">
          <CornerDownLeft className="h-3 w-3" aria-hidden="true" /> open
        </span>
        <span className="flex items-center gap-1">
          <kbd className="rounded border border-slate-200 bg-white px-1">
            Esc
          </kbd>{" "}
          close
        </span>
      </div>
    </div>
  );
}
