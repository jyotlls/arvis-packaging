import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type SetupMeta = {
  projectName?: string;
  databaseName?: string;
  category?: string;
  targetAudience?: string;
  audienceDetails?: string;
  requirements?: string;
};

export const useSetupStatus = () =>
  useQuery({
    queryKey: ["setup", "status"],
    queryFn: () =>
      api.get<{
        needsSetup: boolean;
        database?: string;
        projectName?: string;
        meta?: SetupMeta | null;
      }>("/setup/status"),
    retry: false,
    staleTime: 0,
  });
