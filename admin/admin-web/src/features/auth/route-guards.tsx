import { Navigate, Outlet, useLocation } from "react-router";
import type { Role } from "@/types/api";
import type { FeatureKey } from "@/types/modules";
import { Spinner } from "@/components/ui/spinner";
import { useFeatures } from "@/features/modules/features-context";
import { useSetupStatus } from "@/features/setup/use-setup-status";
import { useAuth } from "./auth-context";

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner className="h-screen" />;
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function RequireRole({ roles }: { roles: Role[] }) {
  const { hasRole } = useAuth();
  return hasRole(...roles) ? <Outlet /> : <Navigate to="/" replace />;
}

/** Sends visitors home when a module is switched off for this site. */
export function RequireFeature({ feature }: { feature: FeatureKey }) {
  const { enabled } = useFeatures();
  return enabled(feature) ? <Outlet /> : <Navigate to="/" replace />;
}

export function GuestOnly() {
  const { user, loading } = useAuth();
  const setup = useSetupStatus();
  const location = useLocation();
  if (loading || setup.isLoading) return <Spinner className="h-screen" />;
  if (user) return <Navigate to="/" replace />;
  // A database with no admin yet is a fresh install: run the setup wizard first.
  // The new-project wizard is the entry point of a fresh install.
  if (setup.data?.needsSetup) {
    return location.pathname === "/setup/new-project" ? (
      <Outlet />
    ) : (
      <Navigate to="/setup" replace />
    );
  }
  return <Outlet />;
}
