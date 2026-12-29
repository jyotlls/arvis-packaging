import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import type { FeatureKey, FeaturesOverview } from "@/types/modules";

interface FeaturesState {
  overview: FeaturesOverview | undefined;
  /** Core areas (dashboard, media, users, settings) pass `undefined`. */
  enabled: (key: FeatureKey | undefined) => boolean;
}

const FeaturesContext = createContext<FeaturesState | null>(null);

/** Loads which modules are switched on for this site and hides everything else. */
export function FeaturesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["features"],
    queryFn: () => api.get<FeaturesOverview>("/admin/features"),
    enabled: !!user,
    staleTime: 60_000,
  });

  const value = useMemo<FeaturesState>(
    () => ({
      overview: data,
      enabled: (key) => !key || data?.effective[key] === true,
    }),
    [data],
  );

  if (user && isLoading) return <Spinner className="h-screen" />;
  return (
    <FeaturesContext.Provider value={value}>
      {children}
    </FeaturesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFeatures() {
  const ctx = useContext(FeaturesContext);
  if (!ctx)
    throw new Error("useFeatures must be used inside <FeaturesProvider>");
  return ctx;
}
