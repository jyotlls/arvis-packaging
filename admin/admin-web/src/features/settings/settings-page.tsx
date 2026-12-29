import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { publicSiteQueryKey } from "@/lib/public-company";
import { SitemapSettings, type SitemapVisibility } from "./sitemap-settings";
import { LightboxSettings, type LightboxSettingsValue } from "./lightbox-settings";

type Obj = Record<string, string | undefined>;
interface Phone {
  countryCode: string;
  number: string;
  label?: string;
}
interface Email {
  email: string;
  label?: string;
}
interface Social {
  platform: string;
  url: string;
}
interface ContactDetails {
  mapUrl?: string;
  mapEmbedUrl?: string;
  phones: Phone[];
  whatsapps: Phone[];
  emails: Email[];
  address: Obj;
}

interface NotificationSettings {
  inquiryEmail?: string;
  inquiryEmailEnabled?: boolean;
  inquiryEmails?: string[];
  smsEnabled?: boolean;
  smsNumbers?: string[];
}

interface WebsiteTag {
  name: string;
  script: string;
  placement: "head" | "body";
  enabled: boolean;
}

interface SeoDefaults {
  siteName?: string;
  defaultMetaTitle?: string;
  defaultMetaDescription?: string;
  defaultOgImage?: string;
  googleSiteVerification?: string;
  gtmId?: string;
  noIndexNoFollow?: boolean;
}

const PLATFORMS = [
  "facebook",
  "x",
  "instagram",
  "pinterest",
  "linkedin",
  "youtube",
];

/** Loads one settings key, edits it locally, saves it back as a whole. */
function SettingForm<T>({
  settingKey,
  readOnly,
  empty,
  normalize,
  children,
}: {
  settingKey: string;
  readOnly: boolean;
  empty: T;
  normalize?: (value: T) => T;
  children: (value: T, set: Dispatch<SetStateAction<T>>) => ReactNode;
}) {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["settings", settingKey],
    queryFn: () => api.get<T>(`/admin/settings/${settingKey}`),
  });
  if (isLoading) return <PageSkeleton />;
  if (error && !data) return <p role="alert" className="text-sm text-red-600">{error.message}</p>;
  return (
    <Editor
      key={JSON.stringify(data)}
      initial={normalize ? normalize(data ?? empty) : data ?? empty}
      save={(v) => api.put(`/admin/settings/${settingKey}`, v)}
      readOnly={readOnly}
      onSaved={() => {
        void queryClient.invalidateQueries({ queryKey: ["settings"] });
        if (settingKey === "company_data") {
          void queryClient.invalidateQueries({ queryKey: publicSiteQueryKey });
        }
      }}
    >
      {children}
    </Editor>
  );
}

function Editor<T>({
  initial,
  save,
  readOnly,
  onSaved,
  children,
}: {
  initial: T;
  save: (v: T) => Promise<unknown>;
  readOnly: boolean;
  onSaved: () => void;
  children: (value: T, set: Dispatch<SetStateAction<T>>) => ReactNode;
}) {
  const [value, setValue] = useState(initial);
  const mutation = useMutation({
    mutationFn: () => save(value),
    onSuccess: () => {
      toast.success("Settings saved");
      onSaved();
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Could not save"),
  });
  const dirty = JSON.stringify(value) !== JSON.stringify(initial);

  return (
    <form
      data-testid="settings-form"
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
      className="max-w-3xl space-y-5 card p-5"
    >
      <fieldset disabled={readOnly || mutation.isPending} className="space-y-5">
        {children(value, setValue)}
      </fieldset>
      {readOnly ? (
        <p className="text-sm text-slate-500">
          You have read-only access to these settings.
        </p>
      ) : (
        <div className="flex items-center gap-3">
          <Button type="submit" data-testid="settings-save" disabled={!dirty || mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Save"}
          </Button>
          {dirty && !mutation.isPending && (
            <span className="text-sm text-amber-600">
              Unsaved changes — click Save to apply them.
            </span>
          )}
        </div>
      )}
    </form>
  );
}

function Rows<R>({
  rows,
  onChange,
  blank,
  addLabel,
  render,
}: {
  rows: R[];
  onChange: (rows: R[]) => void;
  blank: R;
  addLabel: string;
  render: (row: R, set: (patch: Partial<R>) => void) => ReactNode;
}) {
  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="grid flex-1 gap-2 sm:grid-cols-3">
            {render(row, (patch) =>
              onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r))),
            )}
          </div>
          <RecordActionButton
            action="remove"
            aria-label="Remove"
            onClick={() => onChange(rows.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <Button variant="secondary" onClick={() => onChange([...rows, blank])}>
        <Plus className="h-4 w-4" /> {addLabel}
      </Button>
    </div>
  );
}

const TABS = [
  "Company",
  "Contact",
  "Social links",
  "SEO defaults",
  "Theme",
  "Notifications",
  "Website tags",
  "Sitemaps",
  "Lightbox",
] as const;

type SettingsTab = (typeof TABS)[number];
const superAdminTabs = new Set<SettingsTab>(["SEO defaults", "Theme", "Website tags", "Sitemaps"]);

export function SettingsPage() {
  const { hasRole } = useAuth();
  const readOnly = !hasRole("ADMIN", "EDITOR");
  const [selectedTab, setTab] = useState<SettingsTab>("Company");
  const tabs = TABS.filter((t) => !superAdminTabs.has(t) || hasRole("SUPER_ADMIN"));
  const tab = tabs.includes(selectedTab) ? selectedTab : "Company";

  const text = (o: Obj, k: string, set: (n: Obj) => void) => ({
    value: o[k] ?? "",
    onChange: (e: { target: { value: string } }) =>
      set({ ...o, [k]: e.target.value }),
  });

  return (
    <>
      <PageHeader
        title="Site settings"
        description="Company details, contact information and defaults used across the website."
        breadcrumbs={breadcrumbTrail("/settings", "Site settings")}
      />
      <div
        role="tablist"
        className="mb-5 flex flex-wrap gap-1 border-b border-slate-200"
      >
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={t === tab}
            data-testid={`settings-tab-${t}`}
            onClick={() => setTab(t)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium",
              t === tab
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500 hover:text-slate-800",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Company" && (
        <SettingForm<Obj>
          settingKey="company_data"
          readOnly={readOnly}
          empty={{}}
        >
          {(v, set) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Company name">
                  <Input {...text(v, "title", set)} />
                </Field>
                <Field label="Tagline">
                  <Input {...text(v, "tagline", set)} />
                </Field>
                <Field label="Website address (for the “View live site” button)">
                  <Input
                    placeholder="https://example.com"
                    {...text(v, "siteUrl", set)}
                  />
                </Field>
                <Field label="Header button label (e.g. Request a quote)">
                  <Input {...text(v, "headerButtonLabel", set)} />
                </Field>
                <Field label="Header button link (/page-path or https://…)">
                  <Input
                    placeholder="/contact"
                    {...text(v, "headerButtonUrl", set)}
                  />
                </Field>
                <Field label="Footer note (short line under the footer)">
                  <Input {...text(v, "footerNote", set)} />
                </Field>
              </div>
              <ImageField
                label="Logo"
                value={v.logo}
                onChange={(logo) => set({ ...v, logo })}
              />
              <ImageField
                label="Favicon"
                value={v.favicon}
                onChange={(favicon) => set({ ...v, favicon })}
              />
            </>
          )}
        </SettingForm>
      )}

      {tab === "Contact" && (
        <SettingForm<ContactDetails>
          settingKey="contact_details"
          readOnly={readOnly}
          empty={{ phones: [], whatsapps: [], emails: [], address: {} }}
        >
          {(v, set) => (
            <>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Phone numbers</h3>
                <Rows<Phone>
                  rows={v.phones}
                  onChange={(phones) => set({ ...v, phones })}
                  blank={{ countryCode: "+91", number: "" }}
                  addLabel="Add phone"
                  render={(r, s) => (
                    <>
                      <Input
                        aria-label="Country code"
                        value={r.countryCode}
                        onChange={(e) => s({ countryCode: e.target.value })}
                        placeholder="+91"
                      />
                      <Input
                        aria-label="Number"
                        value={r.number}
                        onChange={(e) => s({ number: e.target.value })}
                        placeholder="98765 43210"
                      />
                      <Input
                        aria-label="Label"
                        value={r.label ?? ""}
                        onChange={(e) => s({ label: e.target.value })}
                        placeholder="Label (Sales)"
                      />
                    </>
                  )}
                />
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">WhatsApp numbers</h3>
                <Rows<Phone>
                  rows={v.whatsapps}
                  onChange={(whatsapps) => set({ ...v, whatsapps })}
                  blank={{ countryCode: "+91", number: "" }}
                  addLabel="Add WhatsApp"
                  render={(r, s) => (
                    <>
                      <Input
                        aria-label="Country code"
                        value={r.countryCode}
                        onChange={(e) => s({ countryCode: e.target.value })}
                        placeholder="+91"
                      />
                      <Input
                        aria-label="Number"
                        value={r.number}
                        onChange={(e) => s({ number: e.target.value })}
                      />
                      <Input
                        aria-label="Label"
                        value={r.label ?? ""}
                        onChange={(e) => s({ label: e.target.value })}
                        placeholder="Label"
                      />
                    </>
                  )}
                />
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Email addresses</h3>
                <Rows<Email>
                  rows={v.emails}
                  onChange={(emails) => set({ ...v, emails })}
                  blank={{ email: "" }}
                  addLabel="Add email"
                  render={(r, s) => (
                    <>
                      <Input
                        aria-label="Email"
                        type="email"
                        className="sm:col-span-2"
                        value={r.email}
                        onChange={(e) => s({ email: e.target.value })}
                        placeholder="hello@example.com"
                      />
                      <Input
                        aria-label="Label"
                        value={r.label ?? ""}
                        onChange={(e) => s({ label: e.target.value })}
                        placeholder="Label"
                      />
                    </>
                  )}
                />
              </section>
              <section className="grid gap-4 sm:grid-cols-2">
                <h3 className="text-sm font-semibold sm:col-span-2">Address</h3>
                {(
                  ["line1", "city", "state", "country", "postalCode"] as const
                ).map((k) => (
                  <Field
                    key={k}
                    label={
                      {
                        line1: "Street address",
                        city: "City",
                        state: "State / region",
                        country: "Country",
                        postalCode: "Postal code",
                      }[k]
                    }
                  >
                    <Input
                      {...text(v.address, k, (address) =>
                        set({ ...v, address }),
                      )}
                    />
                  </Field>
                ))}
              </section>
              <section className="grid gap-4">
                <h3 className="text-sm font-semibold">Google Maps</h3>
                <Field label="Directions link">
                  <Input type="url" value={v.mapUrl ?? ""} onChange={(e) => set({ ...v, mapUrl: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
                </Field>
                <Field label="Map embed URL (iframe src)">
                  <Input type="url" value={v.mapEmbedUrl ?? ""} onChange={(e) => set({ ...v, mapEmbedUrl: e.target.value })} placeholder="https://www.google.com/maps/embed?pb=…" />
                </Field>
              </section>
            </>
          )}
        </SettingForm>
      )}

      {tab === "Social links" && (
        <SettingForm<Social[]>
          settingKey="social_links"
          readOnly={readOnly}
          empty={[]}
        >
          {(v, set) => (
            <Rows<Social>
              rows={v}
              onChange={set}
              blank={{ platform: "facebook", url: "" }}
              addLabel="Add link"
              render={(r, s) => (
                <>
                  <Select
                    aria-label="Platform"
                    value={r.platform}
                    onChange={(e) => s({ platform: e.target.value })}
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p === "x"
                          ? "X (Twitter)"
                          : p[0].toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label="URL"
                    className="sm:col-span-2"
                    value={r.url}
                    onChange={(e) => s({ url: e.target.value })}
                    placeholder="https://…"
                  />
                </>
              )}
            />
          )}
        </SettingForm>
      )}

      {tab === "SEO defaults" && (
        <SettingForm<SeoDefaults>
          settingKey="seo_defaults"
          readOnly={readOnly}
          empty={{}}
        >
          {(v, set) => (
            <>
              <p className="text-sm text-slate-500">
                Used when a page has no meta data of its own.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Site name">
                  <Input value={v.siteName ?? ""} onChange={(e) => set({ ...v, siteName: e.target.value })} />
                </Field>
                <Field label="Default meta title">
                  <Input value={v.defaultMetaTitle ?? ""} onChange={(e) => set({ ...v, defaultMetaTitle: e.target.value })} />
                </Field>
                <Field label="Google site verification code">
                  <Input value={v.googleSiteVerification ?? ""} onChange={(e) => set({ ...v, googleSiteVerification: e.target.value })} />
                </Field>
                <Field label="Google Tag Manager ID">
                  <Input placeholder="GTM-XXXXXXX" value={v.gtmId ?? ""} onChange={(e) => set({ ...v, gtmId: e.target.value })} />
                </Field>
              </div>
              <Field label="Default meta description">
                <Input value={v.defaultMetaDescription ?? ""} onChange={(e) => set({ ...v, defaultMetaDescription: e.target.value })} />
              </Field>
              <ImageField
                label="Default social share image"
                value={v.defaultOgImage}
                onChange={(defaultOgImage) => set({ ...v, defaultOgImage })}
              />
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={v.noIndexNoFollow !== false}
                  onChange={(e) => set({ ...v, noIndexNoFollow: e.target.checked })}
                />
                Enable Noindex / Nofollow
              </label>
              <p className="text-sm text-slate-500">
                When enabled, public pages ask search engines to skip indexing them and following their links.
              </p>
            </>
          )}
        </SettingForm>
      )}

      {tab === "Theme" && (
        <SettingForm<Obj> settingKey="theme" readOnly={readOnly} empty={{}}>
          {(v, set) => (
            <>
              <p className="text-sm text-slate-500">
                Brand colours for the website. Tints and shades are derived
                automatically. Leave a colour empty to keep the built-in design.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {(
                  [
                    ["primaryColor", "Primary (dark sections, headers)"],
                    ["accentColor", "Accent (buttons, labels)"],
                    ["highlightColor", "Highlight (hero accents, stats)"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label={`${label} picker`}
                        className="h-10 w-12 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-1"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(String(v[key] ?? ""))
                            ? String(v[key])
                            : "#000000"
                        }
                        onChange={(e) => set({ ...v, [key]: e.target.value })}
                      />
                      <Input placeholder="#rrggbb" {...text(v, key, set)} />
                    </div>
                  </Field>
                ))}
              </div>
            </>
          )}
        </SettingForm>
      )}

      {tab === "Lightbox" && (
        <SettingForm<LightboxSettingsValue>
          settingKey="homepage_lightbox"
          readOnly={readOnly}
          empty={{ enabled: false, items: [] }}
        >
          {(value, set) => <LightboxSettings value={value} set={set} />}
        </SettingForm>
      )}

      {tab === "Sitemaps" && (
        <SettingForm<SitemapVisibility> settingKey="sitemap" readOnly={readOnly} empty={{ hiddenUrls: [] }}>
          {(value, onChange) => <SitemapSettings value={value} onChange={onChange} />}
        </SettingForm>
      )}

      {tab === "Website tags" && (
        <SettingForm<WebsiteTag[]>
          settingKey="website_tags"
          readOnly={readOnly}
          empty={[]}
        >
          {(tags, set) => (
            <>
              <p className="text-sm text-slate-500">
                Paste the full snippet from your provider. Enabled tags run on every public page.
              </p>
              {tags.map((tag, index) => {
                const update = (patch: Partial<WebsiteTag>) =>
                  set(tags.map((item, i) => i === index ? { ...item, ...patch } : item));
                return (
                  <div key={index} className="space-y-3 rounded-lg border border-slate-200 p-4">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <Field label="Tag name">
                          <Input required maxLength={120} placeholder="e.g. Google Analytics" value={tag.name} onChange={(e) => update({ name: e.target.value })} />
                        </Field>
                      </div>
                      <RecordActionButton
                        action="remove"
                        className="mt-5"
                        aria-label={tag.name ? `Remove ${tag.name}` : "Remove tag"}
                        onClick={() => set(tags.filter((_, i) => i !== index))}
                      />
                    </div>
                    <Field label="Script">
                      <Textarea required rows={5} className="font-mono" maxLength={50_000} spellCheck={false} value={tag.script} onChange={(e) => update({ script: e.target.value })} />
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Placement">
                        <Select value={tag.placement} onChange={(e) => update({ placement: e.target.value === "body" ? "body" : "head" })}>
                          <option value="head">Head</option>
                          <option value="body">Body</option>
                        </Select>
                      </Field>
                      <Field label="Status">
                        <Select value={tag.enabled ? "enabled" : "disabled"} onChange={(e) => update({ enabled: e.target.value === "enabled" })}>
                          <option value="enabled">Enabled</option>
                          <option value="disabled">Disabled</option>
                        </Select>
                      </Field>
                    </div>
                  </div>
                );
              })}
              <Button type="button" variant="secondary" onClick={() => set([...tags, { name: "", script: "", placement: "head", enabled: true }])}>
                <Plus className="h-4 w-4" /> Add tag
              </Button>
            </>
          )}
        </SettingForm>
      )}

      {tab === "Notifications" && (
        <SettingForm<NotificationSettings>
          settingKey="notifications"
          readOnly={readOnly}
          empty={{}}
          normalize={({ inquiryEmail, ...value }) => ({
            ...value,
            inquiryEmails: value.inquiryEmails ?? (inquiryEmail ? [inquiryEmail] : []),
            smsNumbers: value.smsNumbers?.map((number) => number.replace(/^\+91(?=\d{10}$)/, "")),
          })}
        >
          {(v, set) => (
            <>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Send new inquiries to these emails</h3>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={v.inquiryEmailEnabled ?? true}
                    onChange={(event) => set({ ...v, inquiryEmailEnabled: event.target.checked })}
                  />
                  Enable inquiry emails
                </label>
                <Rows
                  rows={(v.inquiryEmails ?? []).map((email) => ({ email }))}
                  onChange={(rows) => set({ ...v, inquiryEmails: rows.map(({ email }) => email) })}
                  blank={{ email: "" }}
                  addLabel="Add email address"
                  render={({ email }, update) => (
                    <Input
                      aria-label="Inquiry email address"
                      className="sm:col-span-3"
                      type="email"
                      placeholder="leads@example.com"
                      value={email}
                      onChange={(event) => update({ email: event.target.value })}
                      required
                    />
                  )}
                />
              </section>
              <section className="space-y-3 border-t border-slate-200 pt-4">
                <h3 className="text-sm font-semibold">SMS notifications</h3>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={v.smsEnabled ?? false}
                    onChange={(event) => set({ ...v, smsEnabled: event.target.checked })}
                  />
                  Enable SMS
                </label>
                <Rows
                  rows={(v.smsNumbers ?? []).map((number) => ({ number }))}
                  onChange={(rows) => set({ ...v, smsNumbers: rows.map(({ number }) => number) })}
                  blank={{ number: "" }}
                  addLabel="Add mobile number"
                  render={({ number }, update) => (
                    <Input
                      aria-label="Mobile number"
                      className="sm:col-span-3"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      title="Enter a 10-digit mobile number"
                      placeholder="9876543210"
                      value={number}
                      onChange={(event) => update({ number: event.target.value })}
                      required
                    />
                  )}
                />
              </section>
            </>
          )}
        </SettingForm>
      )}
    </>
  );
}
