import type { ComponentType } from "react";
import {
  Outlet,
  Route,
  createBrowserRouter,
  createRoutesFromElements,
} from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppLayout } from "@/components/layout/app-layout";
import { PageSkeleton } from "@/components/ui/skeleton";
import { AuthProvider } from "@/features/auth/auth-context";
import { LoginPage } from "@/features/auth/login-page";
import {
  GuestOnly,
  RequireAuth,
  RequireFeature,
  RequireRole,
} from "@/features/auth/route-guards";
import { SetupPage } from "@/features/setup/setup-page";
import { FeaturesProvider } from "@/features/modules/features-context";
import { RESOURCE_DEFS } from "@/features/resources/definitions";
import {
  loadAccessLog,
  loadAttributes,
  loadCategories,
  loadDashboard,
  loadInquiries,
  loadMedia,
  loadMenus,
  loadModules,
  loadPageEditor,
  loadPagesList,
  loadProductEditor,
  loadProducts,
  loadResourceForm,
  loadResourceList,
  loadSettings,
  loadUsers,
} from "@/screens";

// Each screen is its own chunk (see screens.ts), so the first load only carries the shell, auth and the login page.
// Route-level `lazy` (rather than React.lazy) makes the router fetch a screen's code *before* switching to it:
// the old screen stays until the new one can render, so there is no skeleton flash and no 300 ms Suspense throttle.
const screen = <C extends ComponentType>(Component: C) => ({ Component });

/** Providers live inside the router so route guards and blockers can use both. */
function Root() {
  return (
    <AuthProvider>
      <FeaturesProvider>
        <Outlet />
      </FeaturesProvider>
    </AuthProvider>
  );
}

// A data router (not <BrowserRouter>) is what makes useBlocker, the "unsaved changes" guard, available.
// basename: the panel's public base path. "/" keeps it at the domain root, "/admin" serves it
// under https://domain/admin/. It must match Vite's `base` (vite.config.ts) - otherwise the
// router sees "/admin/users" and matches no route.
const BASE_PATH = (import.meta.env.VITE_BASE_PATH || "/").replace(/\/+$/, "") || "/";

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Root />} hydrateFallbackElement={<PageSkeleton />}>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<LoginPage passwordReset="request" />} />
        <Route path="/reset-password" element={<LoginPage passwordReset="reset" />} />
        <Route
          path="/setup/new-project"
          element={<SetupPage initialModalOpen />}
        />
      </Route>

      <Route path="/setup" element={<SetupPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route
            index
            lazy={async () => screen((await loadDashboard()).DashboardPage)}
          />
          <Route
            path="media"
            lazy={async () => screen((await loadMedia()).MediaPage)}
          />
          <Route
            path="settings"
            lazy={async () => screen((await loadSettings()).SettingsPage)}
          />

          {/* Config-driven modules: list + create/edit form generated from a definition. */}
          {RESOURCE_DEFS.map((def) => (
            <Route
              key={def.route}
              element={<RequireFeature feature={def.feature} />}
            >
              <Route
                path={def.route}
                lazy={async () => {
                  const { ResourceListPage } = await loadResourceList();
                  return screen(() => <ResourceListPage def={def} />);
                }}
              />
              <Route
                path={`${def.route}/:id`}
                lazy={async () => {
                  const { ResourceFormPage } = await loadResourceForm();
                  return screen(() => <ResourceFormPage def={def} />);
                }}
              />
            </Route>
          ))}

          <Route element={<RequireFeature feature="inquiries" />}>
            <Route
              path="inquiries"
              lazy={async () => screen((await loadInquiries()).InquiriesPage)}
            />
          </Route>
          <Route element={<RequireFeature feature="pages" />}>
            <Route
              path="pages"
              lazy={async () => screen((await loadPagesList()).PagesListPage)}
            />
            <Route
              path="pages/:id"
              lazy={async () => screen((await loadPageEditor()).PageEditorPage)}
            />
          </Route>
          <Route element={<RequireFeature feature="products" />}>
            <Route
              path="products"
              lazy={async () => screen((await loadProducts()).ProductsPage)}
            />
            <Route
              path="products/:id"
              lazy={async () =>
                screen((await loadProductEditor()).ProductEditorPage)
              }
            />
          </Route>
          <Route element={<RequireFeature feature="categories" />}>
            <Route
              path="categories"
              lazy={async () => screen((await loadCategories()).CategoriesPage)}
            />
          </Route>
          <Route element={<RequireFeature feature="attributes" />}>
            <Route path="series" lazy={async () => {
              const { AttributeValuesPage } = await import("@/features/catalogue/series-page");
              return screen(() => <AttributeValuesPage legacySlug="series" />);
            }} />
            <Route path="color" lazy={async () => {
              const { AttributeValuesPage } = await import("@/features/catalogue/series-page");
              return screen(() => <AttributeValuesPage legacySlug="color" />);
            }} />
            <Route path="attribute-values/:slug" lazy={async () => screen((await import("@/features/catalogue/series-page")).AttributeValuesPage)} />
            <Route
              path="attributes"
              lazy={async () => screen((await loadAttributes()).AttributesPage)}
            />
            <Route
              path="attributes/:id"
              lazy={async () =>
                screen((await loadAttributes()).AttributeEditorPage)
              }
            />
          </Route>

          <Route element={<RequireRole roles={["ADMIN"]} />}>
            <Route
              path="users"
              lazy={async () => screen((await loadUsers()).UsersPage)}
            />
            <Route element={<RequireFeature feature="menus" />}>
              <Route
                path="menus"
                lazy={async () => screen((await loadMenus()).MenusPage)}
              />
            </Route>
            <Route element={<RequireFeature feature="access_log" />}>
              <Route
                path="access-log"
                lazy={async () => screen((await loadAccessLog()).AccessLogPage)}
              />
            </Route>
          </Route>
          <Route element={<RequireRole roles={["SUPER_ADMIN"]} />}>
            <Route
              path="modules"
              lazy={async () => screen((await loadModules()).ModulesPage)}
            />
          </Route>

          <Route
            path="*"
            element={<p className="text-slate-500">Page not found.</p>}
          />
        </Route>
      </Route>
    </Route>,
  ),
  { basename: BASE_PATH },
);

export default function App() {
  // Urgent (non-transition) updates: a click switches screens in the same frame instead of after a background render.
  return <RouterProvider router={router} useTransitions={false} />;
}
