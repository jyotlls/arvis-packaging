import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { FeatureDef, FeatureKey, FeaturesOverview } from "@/types/modules";
import { useFeatures } from "./features-context";

/** Per-site module switches. Same code and database everywhere; each site chooses what is on. */
export function ModulesPage() {
  const { overview } = useFeatures();
  const queryClient = useQueryClient();

  const toggle = useMutation({
    mutationFn: ({ key, on }: { key: FeatureKey; on: boolean }) =>
      api.put<FeaturesOverview>("/admin/features", { flags: { [key]: on } }),
    onSuccess: (next) => {
      queryClient.setQueryData(["features"], next);
      void queryClient.invalidateQueries({ queryKey: ["inquiries", "unread"] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (!overview) return null;
  const groups = [...new Set(overview.definitions.map((d) => d.group))];

  const missing = (d: FeatureDef) =>
    (d.requires ?? []).filter((r) => !overview.effective[r]);

  return (
    <>
      <PageHeader
        title="Modules"
        breadcrumbs={breadcrumbTrail("/modules", "Modules")}
        description="Switch features on or off for this site. Turning one off hides it in this panel and makes its API and website data unavailable. Nothing is deleted."
      />
      <div className="max-w-3xl space-y-6">
        {groups.map((group) => (
          <section key={group} data-testid={`module-group-${group}`}>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {group}
            </h2>
            <ul className="divide-y divide-slate-100 overflow-hidden card">
              {overview.definitions
                .filter((d) => d.group === group)
                .map((d) => {
                  const on = overview.raw[d.key];
                  const blocked = missing(d);
                  return (
                    <li
                      key={d.key}
                      data-testid={`module-row-${d.key}`}
                      data-module-key={d.key}
                      className="flex items-center gap-4 px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{d.label}</p>
                        <p className="text-sm text-slate-500">
                          {d.description}
                        </p>
                        {on && blocked.length > 0 && (
                          <p className="mt-1 text-xs text-amber-700">
                            Inactive until you also turn on:{" "}
                            {blocked
                              .map(
                                (k) =>
                                  overview.definitions.find((x) => x.key === k)
                                    ?.label,
                              )
                              .join(", ")}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        role="switch"
                        data-testid={`module-toggle-${d.key}`}
                        aria-checked={on}
                        aria-label={`${d.label} module`}
                        disabled={toggle.isPending}
                        onClick={() => toggle.mutate({ key: d.key, on: !on })}
                        className={cn(
                          "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50",
                          on ? "bg-brand-600" : "bg-slate-300",
                        )}
                      >
                        <span
                          className={cn(
                            "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                            on && "translate-x-5",
                          )}
                        />
                      </button>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
