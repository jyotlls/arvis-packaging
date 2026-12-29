import { useQuery } from "@tanstack/react-query";
import { SwatchBook } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { useFeatures } from "@/features/modules/features-context";
import type { Attribute } from "@/features/catalogue/attributes-page";
import { api } from "@/lib/api";
import { attributeValuesPath, NAV, type NavGroup, type NavItem } from "./nav-config";

/** The sidebar groups this user may see: module switched on and role allowed. Shared by the sidebar and the command palette. */
export function useVisibleNav(): NavGroup[] {
  const { hasRole } = useAuth();
  const { enabled } = useFeatures();
  const { data: attributes = [] } = useQuery({
    queryKey: ["attributes"],
    queryFn: () => api.get<Attribute[]>("/admin/attributes"),
    enabled: enabled("attributes"),
  });
  const attributeItems: NavItem[] = attributes
    .filter(({ isActive }) => isActive)
    .map(({ slug, name }) => ({
      to: attributeValuesPath(slug),
      label: name,
      icon: SwatchBook,
      feature: "attributes",
    }));
  const visible = (item: NavItem) =>
    enabled(item.feature) && (!item.roles || hasRole(...item.roles));
  return NAV.map((g) => ({
    ...g,
    items: (g.label === "Catalogue" ? [...g.items, ...attributeItems] : g.items).filter(visible),
  })).filter(
    (g) => g.items.length > 0,
  );
}
