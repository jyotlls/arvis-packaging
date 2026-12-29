import type { ReactNode } from "react";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";
import type { HomePageData } from "@/types/cms";
import { ItemList } from "./block-forms";

type Data = HomePageData;
type Section<K extends keyof Data> = NonNullable<Data[K]>;

/** One collapsible group of the home page (a section of the page, top to bottom). */
function Group({
  title,
  hint,
  open,
  children,
}: {
  title: string;
  hint?: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={open}
      className="rounded-xl border border-slate-200 bg-white [&_summary]:cursor-pointer"
    >
      <summary className="px-4 py-3 text-sm font-semibold text-slate-800">
        {title}
        {hint && (
          <span className="ml-2 font-normal text-slate-500">{hint}</span>
        )}
      </summary>
      <div className="space-y-3 border-t border-slate-100 p-4">{children}</div>
    </details>
  );
}

function Text({
  label,
  value,
  onChange,
  long,
  placeholder,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  long?: boolean;
  placeholder?: string;
}) {
  return (
    <Field label={label}>
      {long ? (
        <Textarea
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

const Two = ({ children }: { children: ReactNode }) => (
  <div className="grid gap-3 sm:grid-cols-2">{children}</div>
);

/** Plain string list (highlights, ESG pillars). */
function Lines({
  items,
  onChange,
  label,
  add,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  label: string;
  add: string;
}) {
  const rows = items.map((value) => ({ value }));
  return (
    <ItemList<{ value: string }>
      items={rows}
      onChange={(next) => onChange(next.map((r) => r.value))}
      blank={{ value: "" }}
      addLabel={add}
      render={(row, set) => (
        <Text
          label={label}
          value={row.value}
          onChange={(value) => set({ value })}
        />
      )}
    />
  );
}

export function HomePageForm({
  data,
  onChange,
}: {
  data: Data;
  onChange: (data: Data) => void;
}) {
  const up = <K extends keyof Data>(key: K, patch: Partial<Section<K>>) =>
    onChange({ ...data, [key]: { ...(data[key] ?? {}), ...patch } });

  const hero = data.hero ?? ({} as Section<"hero">);
  const intro = data.intro ?? ({} as Section<"intro">);
  const caps = data.capabilities ?? ({} as Section<"capabilities">);
  const action = data.inAction ?? ({} as Section<"inAction">);
  const products = data.products ?? ({} as Section<"products">);
  const highlights = data.highlights ?? ({} as Section<"highlights">);
  const leadership = data.leadership ?? ({} as Section<"leadership">);
  const esg = data.esg ?? ({} as Section<"esg">);
  const faq = data.faq ?? ({} as Section<"faq">);
  const consult = data.consultation ?? ({} as Section<"consultation">);
  const cta = data.cta ?? ({} as Section<"cta">);

  const heading = <K extends keyof Data>(
    key: K,
    s: { eyebrow?: string; title?: string },
  ) => (
    <Two>
      <Text
        label="Small label above the title"
        value={s.eyebrow}
        onChange={(eyebrow) => up(key, { eyebrow } as Partial<Section<K>>)}
      />
      <Text
        label="Title"
        value={s.title}
        onChange={(title) => up(key, { title } as Partial<Section<K>>)}
      />
    </Two>
  );
  const link = <K extends keyof Data>(
    key: K,
    s: { linkLabel?: string; linkUrl?: string },
  ) => (
    <Two>
      <Text
        label="Link text"
        value={s.linkLabel}
        onChange={(linkLabel) => up(key, { linkLabel } as Partial<Section<K>>)}
      />
      <Text
        label="Link address (/page or https://…)"
        value={s.linkUrl}
        onChange={(linkUrl) => up(key, { linkUrl } as Partial<Section<K>>)}
      />
    </Two>
  );

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">
        Every text, number, list, picture and link of the home page, top to
        bottom. A section you leave empty shows the original design's built-in
        content.
      </p>

      <Group title="1. Hero" hint="the big banner" open>
        <Text
          label="Small label"
          value={hero.eyebrow}
          onChange={(eyebrow) => up("hero", { eyebrow })}
        />
        <Two>
          <Text
            label="Headline, first line"
            value={hero.headingLine1}
            onChange={(headingLine1) => up("hero", { headingLine1 })}
          />
          <Text
            label="Headline, highlighted line"
            value={hero.headingHighlight}
            onChange={(headingHighlight) => up("hero", { headingHighlight })}
          />
        </Two>
        <Text
          long
          label="Text under the headline"
          value={hero.text}
          onChange={(text) => up("hero", { text })}
        />
        <ImageField
          label="Background picture"
          value={hero.imageUrl}
          onChange={(imageUrl) => up("hero", { imageUrl })}
        />
        <Text
          label="Picture description (alt text)"
          value={hero.imageAlt}
          onChange={(imageAlt) => up("hero", { imageAlt })}
        />
        <Two>
          <Text
            label="First button text"
            value={hero.primaryLabel}
            onChange={(primaryLabel) => up("hero", { primaryLabel })}
          />
          <Text
            label="First button address"
            value={hero.primaryUrl}
            onChange={(primaryUrl) => up("hero", { primaryUrl })}
          />
          <Text
            label="Second button text"
            value={hero.secondaryLabel}
            onChange={(secondaryLabel) => up("hero", { secondaryLabel })}
          />
          <Text
            label="Second button address"
            value={hero.secondaryUrl}
            onChange={(secondaryUrl) => up("hero", { secondaryUrl })}
          />
        </Two>
        <Field label="Figures under the buttons (up to 4)">
          <ItemList<{ value: string; label: string }>
            items={hero.stats ?? []}
            onChange={(stats) => up("hero", { stats })}
            blank={{ value: "", label: "" }}
            addLabel="Add figure"
            render={(item, set) => (
              <Two>
                <Text
                  label="Value (e.g. 72 KL)"
                  value={item.value}
                  onChange={(value) => set({ value })}
                />
                <Text
                  label="Label"
                  value={item.label}
                  onChange={(label) => set({ label })}
                />
              </Two>
            )}
          />
        </Field>
      </Group>

      <Group title="2. Introduction" hint="title, picture and story">
        <Text
          label="Small label"
          value={intro.eyebrow}
          onChange={(eyebrow) => up("intro", { eyebrow })}
        />
        <Two>
          <Text
            label="Title"
            value={intro.title}
            onChange={(title) => up("intro", { title })}
          />
          <Text
            label="Title, second part (lighter colour)"
            value={intro.titleMuted}
            onChange={(titleMuted) => up("intro", { titleMuted })}
          />
        </Two>
        <ImageField
          label="Picture"
          value={intro.imageUrl}
          onChange={(imageUrl) => up("intro", { imageUrl })}
        />
        <Text
          label="Picture description (alt text)"
          value={intro.imageAlt}
          onChange={(imageAlt) => up("intro", { imageAlt })}
        />
        <Two>
          <Text
            label="Badge value (e.g. 15+)"
            value={intro.badgeValue}
            onChange={(badgeValue) => up("intro", { badgeValue })}
          />
          <Text
            label="Badge label"
            value={intro.badgeLabel}
            onChange={(badgeLabel) => up("intro", { badgeLabel })}
          />
        </Two>
        <Field label='Paragraphs (links allowed: <a href="/page">text</a>)'>
          <ItemList<{ html: string }>
            items={(intro.paragraphs ?? []).map((html) => ({ html }))}
            onChange={(rows) =>
              up("intro", { paragraphs: rows.map((r) => r.html) })
            }
            blank={{ html: "" }}
            addLabel="Add paragraph"
            render={(item, set) => (
              <Textarea
                value={item.html}
                onChange={(e) => set({ html: e.target.value })}
              />
            )}
          />
        </Field>
        {link("intro", intro)}
      </Group>

      <Group title="3. Capabilities" hint="dark numbered grid">
        {heading("capabilities", caps)}
        <ItemList<{ title: string; body?: string }>
          items={caps.items ?? []}
          onChange={(items) => up("capabilities", { items })}
          blank={{ title: "" }}
          addLabel="Add capability"
          render={(item, set) => (
            <>
              <Text
                label="Title"
                value={item.title}
                onChange={(title) => set({ title })}
              />
              <Text
                long
                label="Text"
                value={item.body}
                onChange={(body) => set({ body })}
              />
            </>
          )}
        />
      </Group>

      <Group title="4. Capabilities in action" hint="three pictures">
        {heading("inAction", action)}
        <ItemList<{ imageUrl?: string; title: string; body?: string }>
          items={action.items ?? []}
          onChange={(items) => up("inAction", { items })}
          blank={{ title: "" }}
          addLabel="Add item"
          render={(item, set) => (
            <>
              <ImageField
                label="Picture"
                value={item.imageUrl}
                onChange={(imageUrl) => set({ imageUrl })}
              />
              <Text
                label="Title"
                value={item.title}
                onChange={(title) => set({ title })}
              />
              <Text
                long
                label="Text"
                value={item.body}
                onChange={(body) => set({ body })}
              />
            </>
          )}
        />
      </Group>

      <Group title="5. Product portfolio" hint="four featured products">
        {heading("products", products)}
        <Text
          long
          label="Text"
          value={products.text}
          onChange={(text) => up("products", { text })}
        />
        <ItemList<{ product: string; cas?: string; use?: string }>
          items={products.items ?? []}
          onChange={(items) => up("products", { items })}
          blank={{ product: "" }}
          addLabel="Add product"
          render={(item, set) => (
            <Two>
              <Text
                label="Product"
                value={item.product}
                onChange={(product) => set({ product })}
              />
              <Text
                label="Use (e.g. Antibiotic)"
                value={item.use}
                onChange={(use) => set({ use })}
              />
              <Text
                label="CAS number"
                value={item.cas}
                onChange={(cas) => set({ cas })}
              />
            </Two>
          )}
        />
        {link("products", products)}
      </Group>

      <Group title="6. Key highlights" hint="numbered list">
        {heading("highlights", highlights)}
        <Lines
          items={highlights.items ?? []}
          onChange={(items) => up("highlights", { items })}
          label="Highlight"
          add="Add highlight"
        />
      </Group>

      <Group title="7. Leadership" hint="people cards">
        {heading("leadership", leadership)}
        <ItemList<{ name: string; role?: string; initials?: string }>
          items={leadership.people ?? []}
          onChange={(people) => up("leadership", { people })}
          blank={{ name: "" }}
          addLabel="Add person"
          render={(item, set) => (
            <Two>
              <Text
                label="Name"
                value={item.name}
                onChange={(name) => set({ name })}
              />
              <Text
                label="Role"
                value={item.role}
                onChange={(role) => set({ role })}
              />
              <Text
                label="Initials (blank = automatic)"
                value={item.initials}
                onChange={(initials) => set({ initials })}
              />
            </Two>
          )}
        />
        {link("leadership", leadership)}
      </Group>

      <Group title="8. ESG" hint="text and four pillars">
        {heading("esg", esg)}
        <Text
          long
          label="Text"
          value={esg.text}
          onChange={(text) => up("esg", { text })}
        />
        {link("esg", esg)}
        <Lines
          items={esg.pillars ?? []}
          onChange={(pillars) => up("esg", { pillars })}
          label="Pillar"
          add="Add pillar"
        />
      </Group>

      <Group title="9. FAQ" hint="questions and answers">
        {heading("faq", faq)}
        <ItemList<{ question: string; answer: string }>
          items={faq.items ?? []}
          onChange={(items) => up("faq", { items })}
          blank={{ question: "", answer: "" }}
          addLabel="Add question"
          render={(item, set) => (
            <>
              <Text
                label="Question"
                value={item.question}
                onChange={(question) => set({ question })}
              />
              <Text
                long
                label="Answer"
                value={item.answer}
                onChange={(answer) => set({ answer })}
              />
            </>
          )}
        />
      </Group>

      <Group title="10. Consultation form" hint="the contact form's heading">
        {heading("consultation", consult)}
        <Text
          long
          label="Text"
          value={consult.text}
          onChange={(text) => up("consultation", { text })}
        />
        <p className="text-xs text-slate-500">
          The form fields and where its messages go are managed under Inquiries
          and Settings → Notifications.
        </p>
      </Group>

      <Group title="11. Closing call to action">
        {heading("cta", cta)}
        <Two>
          <Text
            label="Button text"
            value={cta.buttonLabel}
            onChange={(buttonLabel) => up("cta", { buttonLabel })}
          />
          <Text
            label="Button address"
            value={cta.buttonUrl}
            onChange={(buttonUrl) => up("cta", { buttonUrl })}
          />
        </Two>
      </Group>
    </div>
  );
}
