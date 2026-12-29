import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "./breadcrumbs";
import type { Crumb } from "./nav-config";

interface FormActionBarProps {
  title: string;
  backTo: string;
  backLabel: string;
  breadcrumbs?: Crumb[];
  dirty: boolean;
  saving: boolean;
  /** Button text; becomes "Saving…" while `saving`. */
  saveLabel: string;
  saveDisabled?: boolean;
}

/**
 * Sticky top bar of every editor: back link, title (the page's h1), unsaved indicator and the save button.
 * Must sit inside the <form>: Ctrl/Cmd+S submits that form.
 */
export function FormActionBar({
  title,
  backTo,
  backLabel,
  breadcrumbs,
  dirty,
  saving,
  saveLabel,
  saveDisabled,
}: FormActionBarProps) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== "s")
        return;
      e.preventDefault(); // never the browser's "save page as"
      if (saveDisabled || saving) return;
      bar.current?.closest("form")?.requestSubmit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saveDisabled, saving]);

  return (
    <>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div
        ref={bar}
        data-testid="form-action-bar"
        className="sticky top-0 z-10 mb-6 flex items-center gap-3 rounded-xl bg-white/90 px-4 py-3 shadow-sm ring-1 ring-slate-200 backdrop-blur"
      >
        <Link
          to={backTo}
          aria-label={`Back to ${backLabel}`}
          title={`Back to ${backLabel}`}
          className="-ml-1 flex shrink-0 items-center gap-1 rounded-md p-1.5 text-sm text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden md:inline">{backLabel}</span>
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {dirty && (
          <span
            role="status"
            className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-amber-700"
          >
            <span
              className="h-2 w-2 rounded-full bg-amber-500"
              aria-hidden="true"
            />
            <span className="sr-only sm:not-sr-only">Unsaved changes</span>
          </span>
        )}
        <Button
          type="submit"
          data-testid="form-save"
          loading={saving}
          disabled={saveDisabled}
          className="shrink-0"
        >
          {saving ? "Saving…" : saveLabel}
        </Button>
      </div>
    </>
  );
}
