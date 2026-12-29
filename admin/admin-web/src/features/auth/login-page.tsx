import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Eye,
  EyeOff,
  Inbox,
  LayoutTemplate,
  ShieldCheck,
  ToggleRight,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ApiError } from "@/lib/api";
import { usePublicCompany } from "@/lib/public-company";
import { useAuth } from "./auth-context";
import { PasswordResetModal } from "./password-reset-modal";

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});
type FormValues = z.infer<typeof schema>;

const FEATURES = [
  { icon: LayoutTemplate, text: "Edit pages, posts and products in one place" },
  { icon: Inbox, text: "Read and answer website inquiries" },
  { icon: ToggleRight, text: "Switch site modules on or off" },
  { icon: ShieldCheck, text: "Role-based access with an activity log" },
];

/** Name, tagline and logo of the site this panel manages. Any failure just falls back to generic wording. */
function useBrand() {
  const company = usePublicCompany();
  return {
    title: company?.title || "Admin panel",
    tagline: company?.tagline || "Everything for your website, in one place.",
    logo: company?.logo,
  };
}

function BrandPanel() {
  const brand = useBrand();
  return (
    <aside className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-500 p-12 text-white lg:flex">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-20 h-[28rem] w-[28rem] rounded-full bg-indigo-300/10"
      />

      <div className="relative flex items-center gap-3">
        {brand.logo ? (
          <img
            src={brand.logo}
            alt=""
            className="h-11 w-11 rounded-lg bg-white/90 object-contain p-1"
          />
        ) : (
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15 text-lg font-semibold ring-1 ring-white/30">
            {brand.title.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="text-lg font-semibold">{brand.title}</span>
      </div>

      <div className="relative max-w-md">
        <h2 className="text-4xl font-semibold leading-tight tracking-tight">
          Welcome back
        </h2>
        <p className="mt-3 text-lg text-indigo-100">{brand.tagline}</p>
        <ul className="mt-8 space-y-4">
          {FEATURES.map(({ icon: Icon, text }) => (
            <li
              key={text}
              className="flex items-center gap-3 text-sm text-indigo-50"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>

    
      <p class="relative text-xs text-indigo-200">Crafted  &amp; Managed By <a href="https://lightlinksolutions.com/" target="_blank" rel="noopener noreferrer" class="underline hover:no-underline">LLS-INDIA</a></p>

    </aside>
  );
}

export function LoginPage({ passwordReset }: { passwordReset?: "request" | "reset" }) {
  const { login, verifyLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  function showError(err: unknown) {
    setServerError(
      err instanceof ApiError && err.status === 429
        ? "Too many attempts. Try again in a minute."
        : err instanceof ApiError
          ? err.message
          : "Cannot reach the server",
    );
  }

  function finishSignIn() {
    navigate((location.state as { from?: string } | null)?.from ?? "/", {
      replace: true,
    });
  }

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setServerError(null);
    try {
      const result = await login(email, password);
      resetField("password");
      setShowPassword(false);
      if ("challengeId" in result) setChallengeId(result.challengeId);
      else finishSignIn();
    } catch (err) {
      showError(err);
    }
  });

  async function onVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challengeId || verifying) return;
    if (!/^\d{6}$/.test(code)) {
      setServerError("Enter the six-digit code.");
      return;
    }
    setServerError(null);
    setVerifying(true);
    try {
      await verifyLogin(challengeId, code);
      finishSignIn();
    } catch (err) {
      showError(err);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="flex min-h-full bg-slate-50">
      <BrandPanel />

      <div className="flex flex-1 items-center justify-center px-4 py-10 lg:max-w-xl lg:bg-white">
        <form
          data-testid="login-form"
          onSubmit={challengeId ? onVerify : onSubmit}
          noValidate
          className="card route-in w-full max-w-sm space-y-5 p-8 lg:shadow-none lg:ring-0"
        >
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              {challengeId ? "Check your email" : "Admin sign in"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {challengeId
                ? "Enter the six-digit code sent to your registered email. It expires in 10 minutes."
                : "Use your administrator account."}
            </p>
          </div>

          {serverError && (
            <p
              role="alert"
              data-testid="login-error"
              className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
            >
              {serverError}
            </p>
          )}

          {challengeId ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="login-code" className="block text-sm font-medium text-slate-700">
                  Verification code
                </label>
                <Input
                  key="login-code"
                  id="login-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                  autoFocus
                  disabled={verifying}
                  aria-invalid={!!serverError}
                />
              </div>
              <Button type="submit" className="w-full py-2.5" loading={verifying}>
                {verifying ? "Verifying…" : "Verify and sign in"}
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                disabled={verifying}
                onClick={() => {
                  setChallengeId(null);
                  setCode("");
                  setServerError(null);
                }}
              >
                Start over
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-slate-700"
                >
                  Email
                </label>
                <Input
                  id="login-email"
                  data-testid="login-email"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  aria-invalid={!!errors.email}
                  {...register("email")}
                />
                {errors.email && (
                  <p role="alert" className="text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="login-password"
                    data-testid="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="pr-10"
                    aria-invalid={!!errors.password}
                    {...register("password")}
                  />
                  {/* Named by hidden text rather than aria-label: getByLabel('Password') must keep resolving to the input only. */}
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-slate-400 transition-colors hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span className="sr-only">
                      {showPassword ? "Hide password" : "Show password"}
                    </span>
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="text-xs text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                data-testid="login-submit"
                className="w-full py-2.5"
                loading={isSubmitting}
              >
                {isSubmitting ? "Sending code…" : "Sign in"}
              </Button>
              <Link className="block text-center text-sm font-medium text-brand-700 hover:underline" to="/forgot-password" state={location.state}>
                Forgot password?
              </Link>
            </>
          )}
        </form>
      </div>
      {passwordReset && (
        <PasswordResetModal
          key={`${passwordReset}${location.hash}`}
          reset={passwordReset === "reset"}
          onClose={() => navigate("/login", { replace: true, state: location.state })}
        />
      )}
    </div>
  );
}
