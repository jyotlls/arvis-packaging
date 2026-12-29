import { Fragment } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { Crumb } from "./nav-config";

/** Small trail above a page title. An ordered list (not <ul>) keeps it out of "list of items" queries. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
        {items.map((c, i) => (
          <Fragment key={`${c.label}-${i}`}>
            {i > 0 && (
              <ChevronRight
                className="h-3 w-3 text-slate-300"
                aria-hidden="true"
              />
            )}
            <li>
              {c.to ? (
                <Link
                  to={c.to}
                  className="rounded hover:text-brand-700 hover:underline"
                >
                  {c.label}
                </Link>
              ) : (
                <span
                  aria-current={i === items.length - 1 ? "page" : undefined}
                  className={
                    i === items.length - 1
                      ? "font-medium text-slate-700"
                      : undefined
                  }
                >
                  {c.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
