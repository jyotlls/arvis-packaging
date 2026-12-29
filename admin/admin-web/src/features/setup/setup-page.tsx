import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, api } from "@/lib/api";
import { NewProjectModal } from "./new-project-modal";
import { useSetupStatus } from "./use-setup-status";

const MODULES = [
  { key: "blog", label: "Blog", hint: "Articles and categories" },
  { key: "news_events", label: "News & events", hint: "Announcements" },
  { key: "services", label: "Services", hint: "What you offer" },
  { key: "products", label: "Products", hint: "Catalogue with categories" },
  { key: "testimonials", label: "Testimonials", hint: "Customer quotes" },
  { key: "gallery", label: "Gallery", hint: "Image albums" },
  { key: "sliders", label: "Sliders", hint: "Home page banners" },
] as const;

const STEPS = ["Site", "Contact", "Administrator", "Modules"] as const;

const EMPTY = {
  title: "",
  tagline: "",
  siteUrl: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "",
  name: "",
  adminEmail: "",
  password: "",
  confirm: "",
};

/** WordPress-style first-run wizard. Only reachable while the database has no admin user. */
export function SetupPage({
  initialModalOpen = false,
}: {
  initialModalOpen?: boolean;
}) {
  const status = useSetupStatus();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [newProjectOpen, setNewProjectOpen] = useState(initialModalOpen);
  const [step, setStep] = useState(0);
  const [v, setV] = useState(EMPTY);
  const [modules, setModules] = useState<Record<string, boolean>>(
    Object.fromEntries(MODULES.map((m) => [m.key, true])),
  );
  const [starterPages, setStarterPages] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status.isLoading) return <Spinner className="h-screen" />;
  if (!status.data?.needsSetup) return <Navigate to="/login" replace />;

  const set =
    (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setV((p) => ({ ...p, [k]: e.target.value }));

  const stepError = (): string | null => {
    if (step === 0 && !v.title.trim()) return "Enter your site name";
    if (step === 2) {
      if (!v.name.trim()) return "Enter your name";
      if (!/^\S+@\S+\.\S+$/.test(v.adminEmail)) return "Enter a valid email";
      if (v.password.length < 6)
        return "Password needs at least 6 characters";
      if (v.password !== v.confirm) return "Passwords do not match";
    }
    return null;
  };

  const next = () => {
    const e = stepError();
    setError(e);
    if (!e) setStep((s) => s + 1);
  };

  const finish = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.post("/setup", {
        site: { title: v.title, tagline: v.tagline, siteUrl: v.siteUrl },
        contact: {
          email: v.email,
          phone: v.phone,
          address: v.address,
          city: v.city,
          country: v.country,
        },
        admin: { name: v.name, email: v.adminEmail, password: v.password },
        features: modules,
        starterPages,
      });
      await login(v.adminEmail, v.password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Cannot reach the server",
      );
      setBusy(false);
    }
  };

  const text = (
    k: keyof typeof EMPTY,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <Field label={label}>
      <Input value={v[k]} onChange={set(k)} {...props} />
    </Field>
  );

  return (
    <div className="flex min-h-full items-center justify-center bg-slate-50 px-4 py-10">
      <div className="card route-in w-full max-w-lg space-y-6 p-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Welcome — let&apos;s set up your site
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Step {step + 1} of {STEPS.length}: {STEPS[step]}. You can change
            everything later in Settings.
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-3"
            onClick={() => setNewProjectOpen(true)}
          >
            Set up a new project
          </Button>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
          >
            {error}
          </p>
        )}

        {step === 0 && (
          <div className="space-y-4">
            {text("title", "Site name", { autoFocus: true })}
            {text("tagline", "Tagline")}
            {text("siteUrl", "Website address", {
              placeholder: "https://example.com",
            })}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            {text("email", "Contact email (inquiries are sent here)", {
              type: "email",
            })}
            {text("phone", "Phone")}
            {text("address", "Address")}
            <div className="grid grid-cols-2 gap-4">
              {text("city", "City")}
              {text("country", "Country")}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {text("name", "Your name", { autoFocus: true })}
            {text("adminEmail", "Email (used to sign in)", {
              type: "email",
              autoComplete: "username",
            })}
            {text("password", "Password", {
              type: "password",
              autoComplete: "new-password",
            })}
            {text("confirm", "Repeat password", {
              type: "password",
              autoComplete: "new-password",
            })}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            {MODULES.map((m) => (
              <label key={m.key} className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={modules[m.key]}
                  onChange={(e) =>
                    setModules((p) => ({ ...p, [m.key]: e.target.checked }))
                  }
                />
                <span>
                  <span className="font-medium">{m.label}</span>
                  <span className="block text-slate-500">{m.hint}</span>
                </span>
              </label>
            ))}
            <label className="flex items-start gap-3 border-t pt-3 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={starterPages}
                onChange={(e) => setStarterPages(e.target.checked)}
              />
              <span>
                <span className="font-medium">Create starter pages</span>
                <span className="block text-slate-500">
                  Home, About and Contact, added to the header menu
                </span>
              </span>
            </label>
          </div>
        )}

        <div className="flex justify-between">
          <Button
            type="button"
            variant="secondary"
            disabled={step === 0 || busy}
            onClick={() => {
              setError(null);
              setStep((s) => s - 1);
            }}
          >
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={next}>
              Next
            </Button>
          ) : (
            <Button type="button" onClick={finish} loading={busy}>
              Finish setup
            </Button>
          )}
        </div>
      </div>
      <NewProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
      />
    </div>
  );
}
