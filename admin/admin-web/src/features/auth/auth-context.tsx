import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  api,
  refreshSession,
  setSessionLostHandler,
} from "@/lib/api";
import type { Role, User } from "@/types/api";

interface AuthState {
  user: User | null;
  /** True until the first silent refresh finishes, so routes don't flash the login page. */
  loading: boolean;
  login: typeof api.login;
  verifyLogin: (challengeId: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // Set when the first session check failed for a reason other than "not signed in" (server down, rate limit...).
  const [unreachable, setUnreachable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setSessionLostHandler(() => {
      setUser(null);
      queryClient.clear();
    });
    refreshSession()
      .then((session) => setUser(session.user))
      .catch((err) => {
        // A 401 simply means there is no valid session. Anything else is a temporary fault: do not pretend
        // the visitor was signed out; offer a retry instead.
        if (err instanceof ApiError && err.status === 401) setUser(null);
        else setUnreachable(true);
      })
      .finally(() => setLoading(false));
    return () => setSessionLostHandler(null);
  }, [queryClient, attempt]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password);
    if ("user" in result) setUser(result.user);
    return result;
  }, []);

  const verifyLogin = useCallback(async (challengeId: string, code: string) => {
    const session = await api.verifyLogin(challengeId, code);
    setUser(session.user);
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => undefined);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      login,
      verifyLogin,
      logout,
      // SUPER_ADMIN passes every check, mirroring the backend RolesGuard.
      hasRole: (...roles) =>
        !!user && (user.role === "SUPER_ADMIN" || roles.includes(user.role)),
    }),
    [user, loading, login, verifyLogin, logout],
  );

  if (unreachable) {
    return (
      <div
        role="alert"
        className="flex min-h-full flex-col items-center justify-center gap-4 px-4 text-center"
      >
        <h1 className="text-xl font-semibold">
          We can’t reach the server right now
        </h1>
        <p className="max-w-sm text-sm text-slate-500">
          Your session is fine. This is usually a short interruption, so try
          again in a moment.
        </p>
        <Button
          onClick={() => {
            setUnreachable(false);
            setLoading(true);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
