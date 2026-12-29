import type { ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { HomePageForm } from "./home-page-form";
import type {
  Block,
  CardItem,
  FaqItem,
  HeroStat,
  SectionDisplay,
  SectionItem,
  Tone,
} from "@/types/cms";

type Props<T extends Block> = {
  data: T["data"];
  onChange: (data: T["data"]) => void;
};

const LINK_HINT = "/page-path, https://…, mailto:… or #anchor";

const TONES: { value: Tone; label: string }[] = [
  { value: "light", label: "Light (white)" },
  { value: "muted", label: "Muted (soft grey)" },
  { value: "dark", label: "Dark" },
];

function ToneSelect({
  value,
  onChange,
}: {
  value: Tone;
  onChange: (tone: Tone) => void;
}) {
  return (
    <Field label="Background">
      <Select value={value} onChange={(e) => onChange(e.target.value as Tone)}>
        {TONES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function Hero({ data, onChange }: Props<Extract<Block, { type: "hero" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  const stats = data.stats ?? [];
  return (
    <div className="space-y-3">
      <Field label="Small label above the heading">
        <Input
          value={data.eyebrow ?? ""}
          onChange={(e) => set({ eyebrow: e.target.value })}
        />
      </Field>
      <Field label="Heading">
        <Input
          value={data.heading}
          onChange={(e) => set({ heading: e.target.value })}
        />
      </Field>
      <Field label="Sub-heading">
        <Textarea
          value={data.subheading ?? ""}
          onChange={(e) => set({ subheading: e.target.value })}
        />
      </Field>
      <ImageField
        label="Background / side image"
        value={data.imageUrl}
        onChange={(imageUrl) => set({ imageUrl })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Button label">
          <Input
            value={data.ctaLabel ?? ""}
            onChange={(e) => set({ ctaLabel: e.target.value })}
          />
        </Field>
        <Field label={`Button link (${LINK_HINT})`}>
          <Input
            value={data.ctaUrl ?? ""}
            onChange={(e) => set({ ctaUrl: e.target.value })}
          />
        </Field>
        <Field label="Second button label">
          <Input
            value={data.secondaryLabel ?? ""}
            onChange={(e) => set({ secondaryLabel: e.target.value })}
          />
        </Field>
        <Field label="Second button link">
          <Input
            value={data.secondaryUrl ?? ""}
            onChange={(e) => set({ secondaryUrl: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Figures shown under the hero (optional)">
        <ItemList<HeroStat>
          items={stats}
          onChange={(next) => set({ stats: next })}
          blank={{ value: "", label: "" }}
          addLabel="Add figure"
          render={(item, setItem) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Value (e.g. 15+)">
                <Input
                  value={item.value}
                  onChange={(e) => setItem({ value: e.target.value })}
                />
              </Field>
              <Field label="Label">
                <Input
                  value={item.label}
                  onChange={(e) => setItem({ label: e.target.value })}
                />
              </Field>
            </div>
          )}
        />
      </Field>
      <Field label="Alignment">
        <Select
          value={data.align}
          onChange={(e) => set({ align: e.target.value as "left" | "center" })}
        >
          <option value="center">Centered</option>
          <option value="left">Left</option>
        </Select>
      </Field>
    </div>
  );
}

function RichText({
  data,
  onChange,
}: Props<Extract<Block, { type: "richText" }>>) {
  return (
    <RichTextEditor value={data.html} onChange={(html) => onChange({ html })} />
  );
}

function ImageBlock({
  data,
  onChange,
}: Props<Extract<Block, { type: "image" }>>) {
  return (
    <div className="space-y-3">
      <ImageField
        label="Image"
        value={data.url}
        onChange={(url) => onChange({ ...data, url })}
        onAlt={(alt) => !data.alt && onChange({ ...data, alt })}
      />
      <Field label="Alt text (describe the image for screen readers)">
        <Input
          value={data.alt}
          onChange={(e) => onChange({ ...data, alt: e.target.value })}
        />
      </Field>
      <Field label="Caption">
        <Input
          value={data.caption ?? ""}
          onChange={(e) => onChange({ ...data, caption: e.target.value })}
        />
      </Field>
    </div>
  );
}

/** Shared editor for lists of repeated items (cards, FAQ entries). */
export function ItemList<T>({
  items,
  onChange,
  blank,
  render,
  addLabel,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  blank: T;
  render: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
  addLabel: string;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div
          key={i}
          className="relative space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
        >
          <button
            type="button"
            aria-label="Remove item"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            className="absolute right-2 top-2 text-slate-400 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {render(item, (patch) =>
            onChange(
              items.map((it, j) => (j === i ? { ...it, ...patch } : it)),
            ),
          )}
        </div>
      ))}
      <Button variant="secondary" onClick={() => onChange([...items, blank])}>
        <Plus className="h-4 w-4" /> {addLabel}
      </Button>
    </div>
  );
}

function Cards({ data, onChange }: Props<Extract<Block, { type: "cards" }>>) {
  return (
    <div className="space-y-3">
      <Field label="Section title">
        <Input
          value={data.title ?? ""}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
        />
      </Field>
      <ItemList<CardItem>
        items={data.items}
        onChange={(items) => onChange({ ...data, items })}
        blank={{ title: "" }}
        addLabel="Add card"
        render={(item, set) => (
          <>
            <Field label="Card title">
              <Input
                value={item.title}
                onChange={(e) => set({ title: e.target.value })}
              />
            </Field>
            <Field label="Text">
              <Textarea
                value={item.text ?? ""}
                onChange={(e) => set({ text: e.target.value })}
              />
            </Field>
            <ImageField
              label="Image"
              value={item.imageUrl}
              onChange={(imageUrl) => set({ imageUrl })}
            />
            <Field label={`Link (${LINK_HINT})`}>
              <Input
                value={item.linkUrl ?? ""}
                onChange={(e) => set({ linkUrl: e.target.value })}
              />
            </Field>
          </>
        )}
      />
    </div>
  );
}

function Cta({ data, onChange }: Props<Extract<Block, { type: "cta" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  return (
    <div className="space-y-3">
      <Field label="Small label above the heading">
        <Input
          value={data.eyebrow ?? ""}
          onChange={(e) => set({ eyebrow: e.target.value })}
        />
      </Field>
      <Field label="Heading">
        <Input
          value={data.heading}
          onChange={(e) => set({ heading: e.target.value })}
        />
      </Field>
      <Field label="Text (leave a blank line between paragraphs)">
        <Textarea
          value={data.text ?? ""}
          onChange={(e) => set({ text: e.target.value })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Button label">
          <Input
            value={data.buttonLabel}
            onChange={(e) => set({ buttonLabel: e.target.value })}
          />
        </Field>
        <Field label={`Button link (${LINK_HINT})`}>
          <Input
            value={data.buttonUrl}
            onChange={(e) => set({ buttonUrl: e.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}

function Faq({ data, onChange }: Props<Extract<Block, { type: "faq" }>>) {
  return (
    <div className="space-y-3">
      <Field label="Section title">
        <Input
          value={data.title ?? ""}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
        />
      </Field>
      <ItemList<FaqItem>
        items={data.items}
        onChange={(items) => onChange({ ...data, items })}
        blank={{ question: "", answer: "" }}
        addLabel="Add question"
        render={(item, set) => (
          <>
            <Field label="Question">
              <Input
                value={item.question}
                onChange={(e) => set({ question: e.target.value })}
              />
            </Field>
            <Field label="Answer">
              <Textarea
                value={item.answer}
                onChange={(e) => set({ answer: e.target.value })}
              />
            </Field>
          </>
        )}
      />
    </div>
  );
}

const DISPLAYS: { value: SectionDisplay; label: string }[] = [
  { value: "none", label: "No list (text / image only)" },
  { value: "cards", label: "Cards" },
  { value: "bullets", label: "Bullet list" },
  { value: "checklist", label: "Checklist" },
  { value: "steps", label: "Steps" },
  { value: "numbered", label: "Numbered list" },
  { value: "list", label: "Rows (title, tag, details)" },
  { value: "stats", label: "Figures / stats" },
  { value: "people", label: "People (team / board)" },
  { value: "links", label: "Link list" },
  { value: "tiles", label: "Image tiles" },
  { value: "grid", label: "Grid" },
];

function Section({
  data,
  onChange,
}: Props<Extract<Block, { type: "section" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Small label above the title">
          <Input
            value={data.eyebrow ?? ""}
            onChange={(e) => set({ eyebrow: e.target.value })}
          />
        </Field>
        <Field label="Title">
          <Input
            value={data.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Text">
        <RichTextEditor
          value={data.body ?? ""}
          onChange={(body) => set({ body })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <ToneSelect value={data.tone} onChange={(tone) => set({ tone })} />
        <Field label="Layout">
          <Select
            value={data.layout ?? "stacked"}
            onChange={(e) =>
              set({ layout: e.target.value as "stacked" | "split" })
            }
          >
            <option value="stacked">Stacked (list below text)</option>
            <option value="split">Split (list beside text)</option>
          </Select>
        </Field>
        <Field label="List style">
          <Select
            value={data.display}
            onChange={(e) => set({ display: e.target.value as SectionDisplay })}
          >
            {DISPLAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <ImageField
          label="Side image (optional)"
          value={data.imageUrl}
          onChange={(imageUrl) => set({ imageUrl })}
        />
        <div className="space-y-3">
          <Field label="Image description (alt text)">
            <Input
              value={data.imageAlt ?? ""}
              onChange={(e) => set({ imageAlt: e.target.value })}
            />
          </Field>
          <Field label="Image position">
            <Select
              value={data.imageSide}
              onChange={(e) =>
                set({ imageSide: e.target.value as "left" | "right" })
              }
            >
              <option value="right">Right</option>
              <option value="left">Left</option>
            </Select>
          </Field>
        </div>
      </div>
      <Field label="List items">
        <ItemList<SectionItem>
          items={data.items}
          onChange={(items) => set({ items })}
          blank={{ title: "" }}
          addLabel="Add item"
          render={(item, setItem) => (
            <>
              <Field label="Title">
                <Input
                  value={item.title}
                  onChange={(e) => setItem({ title: e.target.value })}
                />
              </Field>
              <Field label="Text">
                <Textarea
                  value={item.text ?? ""}
                  onChange={(e) => setItem({ text: e.target.value })}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Tag / role">
                  <Input
                    value={item.tag ?? ""}
                    onChange={(e) => setItem({ tag: e.target.value })}
                  />
                </Field>
                <Field label="Extra detail">
                  <Input
                    value={item.meta ?? ""}
                    onChange={(e) => setItem({ meta: e.target.value })}
                  />
                </Field>
              </div>
              <ImageField
                label="Image"
                value={item.imageUrl}
                onChange={(imageUrl) => setItem({ imageUrl })}
              />
              <Field label={`Link (${LINK_HINT})`}>
                <Input
                  value={item.linkUrl ?? ""}
                  onChange={(e) => setItem({ linkUrl: e.target.value })}
                />
              </Field>
            </>
          )}
        />
      </Field>
      <Field label="Closing text (below the list)">
        <RichTextEditor
          value={data.footer ?? ""}
          onChange={(footer) => set({ footer })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Button label">
          <Input
            value={data.ctaLabel ?? ""}
            onChange={(e) => set({ ctaLabel: e.target.value })}
          />
        </Field>
        <Field label={`Button link (${LINK_HINT})`}>
          <Input
            value={data.ctaUrl ?? ""}
            onChange={(e) => set({ ctaUrl: e.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}

function TableBlock({
  data,
  onChange,
}: Props<Extract<Block, { type: "table" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  const cell = (r: number, c: number, value: string) =>
    set({
      rows: data.rows.map((row, i) =>
        i === r ? row.map((v, j) => (j === c ? value : v)) : row,
      ),
    });
  const addColumn = () =>
    set({
      columns: [...data.columns, `Column ${data.columns.length + 1}`],
      rows: data.rows.map((row) => [...row, ""]),
    });
  const removeColumn = (c: number) =>
    set({
      columns: data.columns.filter((_, j) => j !== c),
      rows: data.rows.map((row) => row.filter((_, j) => j !== c)),
    });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Small label above the title">
          <Input
            value={data.eyebrow ?? ""}
            onChange={(e) => set({ eyebrow: e.target.value })}
          />
        </Field>
        <Field label="Title">
          <Input
            value={data.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
        <ToneSelect value={data.tone} onChange={(tone) => set({ tone })} />
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              {data.columns.map((col, c) => (
                <th key={c} className="min-w-40 p-2 text-left">
                  <div className="flex items-center gap-1">
                    <Input
                      aria-label={`Column ${c + 1} heading`}
                      value={col}
                      onChange={(e) =>
                        set({
                          columns: data.columns.map((v, j) =>
                            j === c ? e.target.value : v,
                          ),
                        })
                      }
                    />
                    <button
                      type="button"
                      aria-label="Remove column"
                      disabled={data.columns.length <= 1}
                      onClick={() => removeColumn(c)}
                      className="text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </th>
              ))}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, r) => (
              <tr key={r} className="border-t border-slate-100">
                {data.columns.map((_, c) => (
                  <td key={c} className="p-2">
                    <Input
                      aria-label={`Row ${r + 1}, column ${c + 1}`}
                      value={row[c] ?? ""}
                      onChange={(e) => cell(r, c, e.target.value)}
                    />
                  </td>
                ))}
                <td className="p-2">
                  <button
                    type="button"
                    aria-label="Remove row"
                    onClick={() =>
                      set({ rows: data.rows.filter((_, i) => i !== r) })
                    }
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          onClick={() =>
            set({ rows: [...data.rows, data.columns.map(() => "")] })
          }
        >
          <Plus className="h-4 w-4" /> Add row
        </Button>
        <Button
          variant="secondary"
          disabled={data.columns.length >= 12}
          onClick={addColumn}
        >
          <Plus className="h-4 w-4" /> Add column
        </Button>
      </div>
    </div>
  );
}

function ContactBlock({
  data,
  onChange,
}: Props<Extract<Block, { type: "contact" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Small label above the title">
          <Input
            value={data.eyebrow ?? ""}
            onChange={(e) => set({ eyebrow: e.target.value })}
          />
        </Field>
        <Field label="Title">
          <Input
            value={data.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Intro text">
        <Textarea
          value={data.text ?? ""}
          onChange={(e) => set({ text: e.target.value })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Form heading">
          <Input
            value={data.formTitle ?? ""}
            onChange={(e) => set({ formTitle: e.target.value })}
          />
        </Field>
        <ToneSelect value={data.tone} onChange={(tone) => set({ tone })} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={data.showDetails}
          onChange={(e) => set({ showDetails: e.target.checked })}
        />
        Show phone, e-mail and address next to the form (taken from Settings →
        Contact details)
      </label>
    </div>
  );
}

function ProductsBlock({
  data,
  onChange,
}: Props<Extract<Block, { type: "products" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Small label above the title">
          <Input
            value={data.eyebrow ?? ""}
            onChange={(e) => set({ eyebrow: e.target.value })}
          />
        </Field>
        <Field label="Title">
          <Input
            value={data.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Intro text">
        <Textarea
          value={data.text ?? ""}
          onChange={(e) => set({ text: e.target.value })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Display">
          <Select
            value={data.variant}
            onChange={(e) =>
              set({ variant: e.target.value as "catalogue" | "featured" })
            }
          >
            <option value="featured">Featured (few products)</option>
            <option value="catalogue">Full catalogue with filters</option>
          </Select>
        </Field>
        <Field label="Max products (1–100)">
          <Input
            type="number"
            min={1}
            max={100}
            value={data.limit}
            onChange={(e) =>
              set({
                limit: Math.min(100, Math.max(1, Number(e.target.value) || 1)),
              })
            }
          />
        </Field>
        <ToneSelect value={data.tone} onChange={(tone) => set({ tone })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Link label (e.g. View all products)">
          <Input
            value={data.linkLabel ?? ""}
            onChange={(e) => set({ linkLabel: e.target.value })}
          />
        </Field>
        <Field label={`Link (${LINK_HINT})`}>
          <Input
            value={data.linkUrl ?? ""}
            onChange={(e) => set({ linkUrl: e.target.value })}
          />
        </Field>
      </div>
      <p className="text-xs text-slate-500">
        Products themselves are managed under Products in the sidebar.
      </p>
    </div>
  );
}

function VideoBlock({
  data,
  onChange,
}: Props<Extract<Block, { type: "video" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Small label above the title">
          <Input
            value={data.eyebrow ?? ""}
            onChange={(e) => set({ eyebrow: e.target.value })}
          />
        </Field>
        <Field label="Title">
          <Input
            value={data.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Video link (YouTube or Vimeo, https://…)">
        <Input
          placeholder="https://www.youtube.com/watch?v=…"
          value={data.url}
          onChange={(e) => set({ url: e.target.value })}
        />
      </Field>
      <ToneSelect value={data.tone} onChange={(tone) => set({ tone })} />
    </div>
  );
}

function TestimonialsBlock({
  data,
  onChange,
}: Props<Extract<Block, { type: "testimonials" }>>) {
  const set = (patch: Partial<typeof data>) => onChange({ ...data, ...patch });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Small label above the title">
          <Input
            value={data.eyebrow ?? ""}
            onChange={(e) => set({ eyebrow: e.target.value })}
          />
        </Field>
        <Field label="Title">
          <Input
            value={data.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="How many to show (1–24)">
          <Input
            type="number"
            min={1}
            max={24}
            value={data.limit}
            onChange={(e) =>
              set({
                limit: Math.min(24, Math.max(1, Number(e.target.value) || 1)),
              })
            }
          />
        </Field>
        <ToneSelect value={data.tone} onChange={(tone) => set({ tone })} />
      </div>
      <p className="text-xs text-slate-500">
        Quotes come from Testimonials in the sidebar (published ones only).
      </p>
    </div>
  );
}

/** Renders the right form for a block. `block` is a discriminated union, so each branch is typed. */
export function BlockForm({
  block,
  onChange,
}: {
  block: Block;
  onChange: (block: Block) => void;
}) {
  switch (block.type) {
    case "hero":
      return (
        <Hero
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "richText":
      return (
        <RichText
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "image":
      return (
        <ImageBlock
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "cards":
      return (
        <Cards
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "cta":
      return (
        <Cta
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "faq":
      return (
        <Faq
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "section":
      return (
        <Section
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "table":
      return (
        <TableBlock
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "contact":
      return (
        <ContactBlock
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "products":
      return (
        <ProductsBlock
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "video":
      return (
        <VideoBlock
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "testimonials":
      return (
        <TestimonialsBlock
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
    case "homePage":
      return (
        <HomePageForm
          data={block.data}
          onChange={(data) => onChange({ ...block, data })}
        />
      );
  }
}
