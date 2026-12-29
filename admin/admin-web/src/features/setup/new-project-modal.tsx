import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, api } from "@/lib/api";
import { useSetupStatus } from "./use-setup-status";

const CATEGORIES = [
  { value: "website", label: "Website (any kind)" },
  { value: "ceramic_tiles", label: "Ceramic tiles" },
  { value: "other", label: "Other" },
] as const;

const AUDIENCES = [
  { value: "domestic", label: "Domestic" },
  { value: "international", label: "International" },
  { value: "other", label: "Other (specify)" },
] as const;

const STEPS = [
  "New project",
  "Site",
  "Category & audience",
  "Requirements",
  "Administrator",
];

const EMPTY = {
  projectName: "",
  title: "",
  tagline: "",
  siteUrl: "",
  category: "website",
  categoryDetails: "",
  audience: "domestic",
  audienceDetails: "",
  requirements: "",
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

type Values = typeof EMPTY;

/** New-project wizard: asks the project/database questions, then runs the setup API. */
export function NewProjectModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const status = useSetupStatus();
  const [step, setStep] = useState(0);
  const [v, setV] = useState<Values>(EMPTY);
  const [modules, setModules] = useState<Record<string, boolean>>(
    Object.fromEntries([
      ["blog", true],
      ["news_events", true],
      ["services", true],
      ["products", true],
      ["testimonials", true],
      ["gallery", true],
      ["sliders", true],
    ]),
  );
  const [starterPages, setStarterPages] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    onClose();
  };

  const set =
    (k: keyof Values) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setV((p) => ({ ...p, [k]: e.target.value }));

  const stepError = (): string | null => {
    const projectName = v.projectName || status.data?.projectName || "";
    if (step === 0 && !projectName.trim()) return "Enter your project name";
    if (step === 1 && !v.title.trim()) return "Enter your site name";
    if (step === 4) {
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
        projectName: v.projectName || status.data?.projectName,
        category: v.category,
        targetAudience: v.audience,
        audienceDetails: v.audience === "other" ? v.audienceDetails : undefined,
        requirements: v.requirements,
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
      onClose();
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Cannot reach the server",
      );
      setBusy(false);
    }
  };

  const select = (
    k: keyof Values,
    options: readonly { value: string; label: string }[],
    label: string,
  ) => (
    <Field label={label}>
      <Select
        value={String(v[k])}
        onChange={(e) => setV((p) => ({ ...p, [k]: e.target.value }))}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </Field>
  );

  const textField = (
    label: string,
    key: keyof Values,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <Field label={label}>
      <Input value={v[key]} onChange={set(key)} {...props} />
    </Field>
  );

  return (
    <Modal open={open} title="New project" onClose={close} wide>
      <div className="space-y-4">
        <p className="text-sm text-slate-500">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}.
        </p>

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
            <Field label="Project name">
              <Input
                value={v.projectName || status.data?.projectName || ""}
                onChange={set("projectName")}
                autoFocus
              />
            </Field>
            <Field label="Database (created by the installer)">
              <Input value={status.data?.database ?? "—"} readOnly disabled />
            </Field>
            <p className="text-xs text-slate-500">
              The database is set in <code>admin-backend\.env</code>
              (<code>DATABASE_URL</code>); it cannot be changed here.
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            {textField("Site name", "title", { autoFocus: true })}
            {textField("Tagline", "tagline")}
            {textField("Website address", "siteUrl", {
              placeholder: "https://example.com",
            })}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {select("category", CATEGORIES, "Category of project")}
            {v.category === "other" &&
              textField("Category details", "categoryDetails", {
                autoFocus: true,
              })}
            {select("audience", AUDIENCES, "Target audience")}
            {v.audience === "other" &&
              textField("Audience details", "audienceDetails", {
                autoFocus: true,
              })}
          </div>
        )}

        {step === 3 && (
          <Field label="Any other requirements?">
            <Textarea
              value={v.requirements}
              onChange={set("requirements")}
              placeholder="Opening hours, languages, integrations, themes…"
            />
          </Field>
        )}

        {step === 4 && (
          <div className="space-y-4">
            {textField("Your name", "name", { autoFocus: true })}
            {textField("Email (used to sign in)", "adminEmail", {
              type: "email",
            })}
            {textField("Password", "password", {
              type: "password",
              autoComplete: "new-password",
            })}
            {textField("Repeat password", "confirm", {
              type: "password",
              autoComplete: "new-password",
            })}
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
              Set up the project
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

const MODULES = [
  { key: "blog", label: "Blog", hint: "Articles and categories" },
  { key: "news_events", label: "News & events", hint: "Announcements" },
  { key: "services", label: "Services", hint: "What you offer" },
  { key: "products", label: "Products", hint: "Catalogue with categories" },
  { key: "testimonials", label: "Testimonials", hint: "Customer quotes" },
  { key: "gallery", label: "Gallery", hint: "Image albums" },
  { key: "sliders", label: "Sliders", hint: "Home page banners" },
] as const;
