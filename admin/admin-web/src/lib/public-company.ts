import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

interface PublicSite {
  settings?: {
    company_data?: { title?: string; tagline?: string; logo?: string; favicon?: string };
  };
}

export const publicSiteQueryKey = ["public", "site"] as const;

export function usePublicCompany() {
  const { data } = useQuery({
    queryKey: publicSiteQueryKey,
    queryFn: () => api.get<PublicSite>("/public/site"),
    retry: false,
    staleTime: 5 * 60_000,
  });
  return data?.settings?.company_data;
}
