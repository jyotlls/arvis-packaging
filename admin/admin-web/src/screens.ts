/**
 * Loaders for every lazily loaded screen. This file imports nothing heavy on purpose: preload.ts pulls it in
 * from index.html so the screen being opened can start downloading before the main bundle has even finished loading.
 */
export const loadAccessLog = () =>
  import("@/features/access-log/access-log-page");
export const loadAttributes = () =>
  import("@/features/catalogue/attributes-page");
export const loadCategories = () =>
  import("@/features/catalogue/categories-page");
export const loadProductEditor = () =>
  import("@/features/catalogue/product-editor-page");
export const loadProducts = () => import("@/features/catalogue/products-page");
export const loadDashboard = () =>
  import("@/features/dashboard/dashboard-page");
export const loadInquiries = () =>
  import("@/features/inquiries/inquiries-page");
export const loadMedia = () => import("@/features/media/media-page");
export const loadMenus = () => import("@/features/menus/menus-page");
export const loadModules = () => import("@/features/modules/modules-page");
export const loadPageEditor = () => import("@/features/pages/page-editor-page");
export const loadPagesList = () => import("@/features/pages/pages-list-page");
export const loadResourceForm = () =>
  import("@/features/resources/resource-form-page");
export const loadResourceList = () =>
  import("@/features/resources/resource-list-page");
export const loadSettings = () => import("@/features/settings/settings-page");
export const loadUsers = () => import("@/features/users/users-page");

/**
 * Deep links and reloads: start fetching the opened screen's code now, in parallel with the session check,
 * instead of after it.
 */
export function preloadScreenFor(pathname: string) {
  const [first = "", second] = pathname.split("/").filter(Boolean);
  const known: Record<string, () => Promise<unknown>> = {
    "": loadDashboard,
    media: loadMedia,
    settings: loadSettings,
    inquiries: loadInquiries,
    menus: loadMenus,
    users: loadUsers,
    modules: loadModules,
    "access-log": loadAccessLog,
    categories: loadCategories,
    attributes: loadAttributes,
    pages: second ? loadPageEditor : loadPagesList,
    products: second ? loadProductEditor : loadProducts,
  };
  if (first === "login") return;
  // A failed warm-up is harmless: the screen retries the same import when it renders.
  const warm = (p: Promise<unknown>) => void p.catch(() => undefined);
  const load = known[first];
  if (load) return warm(load());
  warm(loadResourceList());
  if (second) warm(loadResourceForm());
}
