import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NavLink, useLocation } from "react-router";
import { ChevronDown, ExternalLink, KeyRound, LogOut, Search, X } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { ChangePasswordModal } from "@/features/auth/change-password-modal";
import { useFeatures } from "@/features/modules/features-context";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { mediaSrc } from "@/lib/media";
import { NAV, type NavItem } from "./nav-config";
import { useVisibleNav } from "./use-visible-nav";

interface CompanyData {
  title?: string;
  logo?: string;
  siteUrl?: string;
}

const STORAGE_KEY = "admin.nav.collapsed";

const readCollapsed = (): Record<string, boolean> => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<
      string,
      boolean
    >;
  } catch {
    return {};
  }
};

const pathOf = (to: string) => to.split("?")[0];
const isInside = (pathname: string, item: NavItem) =>
  item.to === "/" ? pathname === "/" : pathname.startsWith(pathOf(item.to));

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onSearch: () => void;
}

export function Sidebar({ open, onClose, onSearch }: SidebarProps) {
  const { user, logout } = useAuth();
  const [changingPassword, setChangingPassword] = useState(false);
  const { enabled } = useFeatures();
  const location = useLocation();
  const nav = useRef<HTMLElement>(null);
  const [collapsed, setCollapsed] =
    useState<Record<string, boolean>>(readCollapsed);

  const company = useQuery({
    queryKey: ["settings", "company_data"],
    queryFn: () => api.get<CompanyData>("/admin/settings/company_data"),
    staleTime: 60_000,
  });
  const unread = useQuery({
    queryKey: ["inquiries", "unread"],
    queryFn: () => api.get<{ total: number }>("/admin/inquiries/unread-count"),
    enabled: enabled("inquiries"),
    refetchInterval: 60_000,
  });

  const groups = useVisibleNav();
  // The live-site footer appears once settings load and shrinks the list, so re-check the scroll position then too.
  const siteUrl = company.data?.siteUrl;

  // Keep the page you are on visible, even when the list is long and scrolled.
  useEffect(() => {
    nav.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [location.pathname, siteUrl]);

  const toggle = (label: string) =>
    setCollapsed((prev) => {
      const next = { ...prev, [label]: !prev[label] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* private mode: the choice just isn't remembered */
      }
      return next;
    });

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform lg:shadow-none lg:static lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="shrink-0 border-b border-slate-200 p-4">
        <div className="flex items-center gap-3">
          {company.data?.logo ? (
            <img
              src={mediaSrc(company.data.logo)}
              alt=""
              className="h-11 w-11 rounded-md border border-slate-200 object-contain"
            />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brand-600 text-lg font-semibold text-white">
              {(company.data?.title || user?.name || "A")
                .charAt(0)
                .toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">
              {company.data?.title || "Admin panel"}
            </p>
          </div>
          <button
            className="lg:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={onSearch}
          data-testid="sidebar-search"
          className="mt-3 flex w-full items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-sm text-slate-500 transition-colors hover:border-slate-300 hover:bg-white"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span className="flex-1">Search…</span>
          <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
            Ctrl K
          </kbd>
        </button>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <NavLink
            to="/settings"
            onClick={onClose}
            data-testid="sidebar-settings"
            className="rounded-md border border-slate-300 px-2 py-1.5 text-center text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Settings
          </NavLink>
          <button
            onClick={() => void logout()}
            data-testid="sidebar-logout"
            className="flex items-center justify-center gap-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
          <button
            type="button"
            onClick={() => setChangingPassword(true)}
            className="col-span-2 flex items-center justify-center gap-1.5 rounded-md border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <KeyRound className="size-3.5" aria-hidden="true" /> Change password
          </button>
        </div>
        {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
      </div>

      {/* Only this middle part scrolls: the profile block above and the live-site button below stay put. */}
      <nav
        ref={nav}
        aria-label="Main"
        data-testid="sidebar-nav"
        className="thin-scroll min-h-0 flex-1 overflow-y-auto px-2 py-3"
      >
        {groups.map((group) => {
          const hasActive = group.items.some((i) =>
            isInside(location.pathname, i),
          );
          const isOpen = hasActive || !collapsed[group.label];
          return (
            <section key={group.label} data-testid={`nav-group-${group.label}`} className="mb-1">
              <button
                type="button"
                onClick={() => toggle(group.label)}
                aria-expanded={isOpen}
                data-testid={`nav-group-toggle-${group.label}`}
                className="flex w-full items-center justify-between rounded px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-700"
              >
                {group.label}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    !isOpen && "-rotate-90",
                  )}
                />
              </button>
              {isOpen && (
                <ul className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => (
                    <li key={item.to} data-testid={`nav-item-${item.to}`}>
                      <NavLink
                        to={item.to}
                        // exact match when another sidebar item lives below this path (e.g. /gallery vs /gallery/albums)
                        end={
                          item.to === "/" ||
                          !!item.children ||
                          NAV.some((g) => g.items.some((o) => o.to.startsWith(`${item.to}/`))) ||
                          (item.to === "/gallery" && !item.children)
                        }
                        onClick={onClose}
                        data-testid={`nav-link-${item.to}`}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                            isActive && !item.children
                              ? "bg-brand-50 text-brand-700"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                          )
                        }
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.badge === "inquiries" && !!unread.data?.total && (
                          <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                            {unread.data.total > 99 ? "99+" : unread.data.total}
                          </span>
                        )}
                      </NavLink>
                      {item.children && (
                        <ul className="ml-7 mt-0.5 space-y-0.5 border-l border-slate-200 pl-3">
                          {item.children.map((c) => (
                            <li key={c.to} data-testid={`nav-subitem-${c.to}`}>
                              <NavLink
                                to={c.to}
                                onClick={onClose}
                                data-testid={`nav-sublink-${c.to}`}
                                className={() =>
                                  cn(
                                    "block rounded px-2 py-1 text-[13px]",
                                    location.pathname + location.search === c.to
                                      ? "bg-brand-50 font-medium text-brand-700"
                                      : "text-slate-500 hover:text-slate-800",
                                  )
                                }
                              >
                                {c.label}
                              </NavLink>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </nav>

      {siteUrl && (
        <div className="shrink-0 border-t border-slate-200 p-3">
          <a
            href={siteUrl}
            target="_blank"
            rel="noreferrer"
            data-testid="sidebar-view-site"
            className="flex items-center justify-center gap-2 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
          >
            <ExternalLink className="h-4 w-4" /> View live site
          </a>
        </div>
      )}
    </aside>
  );
}
