import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Boxes,
  FileText,
  Image,
  Inbox,
  Plus,
  SlidersHorizontal,
  Upload,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { useFeatures } from "@/features/modules/features-context";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { greeting, timeAgo } from "@/lib/time";
import type { Role } from "@/types/api";
import type { FeatureKey } from "@/types/modules";

interface Stat {
  label: string;
  /** List endpoint; `limit=1` keeps the payload tiny because only meta.total is read. */
  path: string;
  to: string;
  icon: LucideIcon;
  /** Soft chip colours: a different hue per card. */
  tone: string;
  feature?: FeatureKey;
  role?: Role;
}

const STATS: Stat[] = [
  {
    label: "Unread inquiries",
    path: "/admin/inquiries?isRead=false&limit=1",
    to: "/inquiries",
    icon: Inbox,
    tone: "bg-rose-50 text-rose-600",
    feature: "inquiries",
  },
  {
    label: "Pages",
    path: "/admin/pages?limit=1",
    to: "/pages",
    icon: FileText,
    tone: "bg-indigo-50 text-indigo-600",
    feature: "pages",
  },
  {
    label: "Services",
    path: "/admin/services?limit=1",
    to: "/services",
    icon: Wrench,
    tone: "bg-sky-50 text-sky-600",
    feature: "services",
  },
  {
    label: "Blog posts",
    path: "/admin/blog?limit=1",
    to: "/blog",
    icon: BookOpen,
    tone: "bg-emerald-50 text-emerald-600",
    feature: "blog",
  },
  {
    label: "Products",
    path: "/admin/products?limit=1",
    to: "/products",
    icon: Boxes,
    tone: "bg-amber-50 text-amber-600",
    feature: "products",
  },
  {
    label: "Home sliders",
    path: "/admin/sliders?limit=1",
    to: "/sliders",
    icon: SlidersHorizontal,
    tone: "bg-violet-50 text-violet-600",
    feature: "sliders",
  },
  {
    label: "Media files",
    path: "/admin/media?limit=1",
    to: "/media",
    icon: Image,
    tone: "bg-teal-50 text-teal-600",
  },
  {
    label: "Users",
    path: "/admin/users?limit=1",
    to: "/users",
    icon: Users,
    tone: "bg-orange-50 text-orange-600",
    role: "ADMIN",
  },
];

interface QuickAction {
  label: string;
  to: string;
  icon: LucideIcon;
  feature?: FeatureKey;
  role?: Role;
}

const QUICK_ACTIONS: QuickAction[] = [
  { label: "New page", to: "/pages/new", icon: Plus, feature: "pages" },
  { label: "New post", to: "/blog/new", icon: Plus, feature: "blog" },
  {
    label: "New service",
    to: "/services/new",
    icon: Plus,
    feature: "services",
  },
  {
    label: "New product",
    to: "/products/new",
    icon: Plus,
    feature: "products",
  },
  { label: "Upload media", to: "/media", icon: Upload },
];

interface InquiryItem {
  id: string;
  name: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
interface PageItem {
  id: string;
  title: string;
  slug: string;
  isHome: boolean;
  updatedAt: string;
}

function PanelHeader({
  title,
  to,
  linkLabel,
}: {
  title: string;
  to: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <Link
        to={to}
        className="rounded text-xs font-medium text-brand-700 hover:underline"
      >
        {linkLabel}
      </Link>
    </div>
  );
}

function RowSkeletons() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="divide-y divide-slate-100"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="space-y-2 px-5 py-3.5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      ))}
    </div>
  );
}

function RecentInquiries({ now }: { now: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", "inquiries"],
    queryFn: () => api.list<InquiryItem>("/admin/inquiries?limit=5"),
  });
  return (
    <section className="card overflow-hidden">
      <PanelHeader
        title="Recent inquiries"
        to="/inquiries"
        linkLabel="View inbox"
      />
      {isLoading ? (
        <RowSkeletons />
      ) : error ? (
        <p className="p-5 text-sm text-red-600">{error.message}</p>
      ) : !data?.items.length ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">
          No inquiries yet. Messages from your website forms will show up here.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {data.items.map((i) => (
            <li key={i.id}>
              <Link
                to="/inquiries"
                className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
              >
                <span
                  className={cn(
                    "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                    i.isRead ? "bg-slate-200" : "bg-brand-600",
                  )}
                  title={i.isRead ? "Read" : "Unread"}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span
                      className={cn(
                        "truncate text-sm",
                        i.isRead
                          ? "text-slate-700"
                          : "font-semibold text-slate-900",
                      )}
                    >
                      {i.name}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">
                      {timeAgo(i.createdAt, now)}
                    </span>
                  </span>
                  <span className="block truncate text-sm text-slate-500">
                    {i.message.replace(/\s+/g, " ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RecentPages({ now }: { now: number }) {
  // The API lists the home page first, so ask for a few more and show the five most recently touched.
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", "pages"],
    queryFn: () => api.list<PageItem>("/admin/pages?limit=20"),
  });
  const items = data?.items
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);
  return (
    <section className="card overflow-hidden">
      <PanelHeader
        title="Recently updated pages"
        to="/pages"
        linkLabel="All pages"
      />
      {isLoading ? (
        <RowSkeletons />
      ) : error ? (
        <p className="p-5 text-sm text-red-600">{error.message}</p>
      ) : !items?.length ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">
          No pages yet. Create your first page to get started.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((p) => (
            <li key={p.id}>
              <Link
                to={`/pages/${p.id}`}
                className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">
                    {p.title}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {p.isHome ? "/" : `/${p.slug}`}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-slate-500">
                  {timeAgo(p.updatedAt, now)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function DashboardPage() {
  const { user, hasRole } = useAuth();
  const { enabled } = useFeatures();
  const [now] = useState(() => Date.now());
  const stats = STATS.filter(
    (s) => enabled(s.feature) && (!s.role || hasRole(s.role)),
  );
  const actions = QUICK_ACTIONS.filter(
    (a) => enabled(a.feature) && (!a.role || hasRole(a.role)),
  );

  const results = useQueries({
    queries: stats.map((s) => ({
      queryKey: ["stats", s.path],
      queryFn: () => api.list<unknown>(s.path),
    })),
  });

  return (
    <>
      <PageHeader
        title={`Welcome, ${user?.name}`}
        description={`${greeting(new Date(now))}. Here is a quick look at your site.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => {
          const r = results[i];
          return (
            <Link
              key={s.path}
              to={s.to}
              className="card group flex items-center gap-4 p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-500/40"
            >
              <span
                className={cn(
                  "rounded-xl p-3 transition-transform group-hover:scale-105",
                  s.tone,
                )}
              >
                <s.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm text-slate-500">{s.label}</p>
                {r?.isLoading ? (
                  <Skeleton className="mt-1 h-8 w-12" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                    {r?.data?.meta.total ?? "–"}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {actions.length > 0 && (
        <section aria-labelledby="quick-actions" className="mt-8">
          <h2
            id="quick-actions"
            className="mb-3 text-sm font-semibold text-slate-900"
          >
            Quick actions
          </h2>
          <div className="flex flex-wrap gap-3">
            {actions.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-brand-700 hover:ring-brand-500/50"
              >
                <a.icon className="h-4 w-4 text-brand-600" aria-hidden="true" />{" "}
                {a.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      {(enabled("inquiries") || enabled("pages")) && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {enabled("inquiries") && <RecentInquiries now={now} />}
          {enabled("pages") && <RecentPages now={now} />}
        </div>
      )}
    </>
  );
}
