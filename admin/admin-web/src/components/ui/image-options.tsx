import { RecordActionButton } from "./record-action-button";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { AlignCenter, AlignLeft, AlignRight, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ImageAlign } from "./image-extension";

const PRESETS: { label: string; width: string | null }[] = [
  { label: "Small", width: "300px" },
  { label: "Medium", width: "600px" },
  { label: "Large", width: "900px" },
  { label: "Full width", width: "100%" },
  { label: "Original", width: null },
];

/** "320px" -> { n: "320", unit: "px" } */
const split = (v: unknown): { n: string; unit: "px" | "%" } => {
  const m = typeof v === "string" ? v.match(/^(\d+(?:\.\d+)?)(px|%)$/) : null;
  return m ? { n: m[1], unit: m[2] as "px" | "%" } : { n: "", unit: "px" };
};

const field =
  "h-8 rounded-md border border-slate-300 bg-white px-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30";

/**
 * Options bar shown while an image is selected in the editor: description (alt), width / height in px or %,
 * size presets, alignment and removal. "Auto" height keeps the picture's proportions.
 */
export function ImageOptions({ editor }: { editor: Editor }) {
  const img = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor?.isActive("image")
        ? (editor.getAttributes("image") as {
            alt?: string;
            width?: string | null;
            height?: string | null;
            align?: ImageAlign | null;
          })
        : null,
  });
  if (!img) return null;

  const set = (attrs: Record<string, unknown>) =>
    editor.commands.updateAttributes("image", attrs);
  const w = split(img.width);
  const h = split(img.height);
  const setSize = (key: "width" | "height", n: string, unit: string) =>
    set({ [key]: n.trim() === "" ? null : `${n.trim()}${unit}` });

  return (
    <div role="group" aria-label="Image options" className="flex items-end gap-x-4 gap-y-2 overflow-x-auto border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 [&>*]:shrink-0 sm:flex-wrap sm:overflow-visible">
      <label className="flex min-w-48 flex-1 flex-col gap-1">
        Description (alt text)
        <input
          className={field}
          value={img.alt ?? ""}
          maxLength={200}
          placeholder="Describe the image"
          onChange={(e) => set({ alt: e.target.value })}
        />
      </label>

      {(
        [
          ["width", "Width", w],
          ["height", "Height", h],
        ] as const
      ).map(([key, label, v]) => (
        <div key={key} className="flex flex-col gap-1">
          {label}
          <span className="flex gap-1">
            <input
              className={cn(field, "w-20")}
              type="number"
              aria-label={`Image ${label.toLowerCase()}`}
              min={1}
              max={4000}
              value={v.n}
              placeholder="auto"
              onChange={(e) => setSize(key, e.target.value, v.unit)}
            />
            <select
              className={field}
              value={v.unit}
              onChange={(e) => v.n && setSize(key, v.n, e.target.value)}
              aria-label={`${label} unit`}
            >
              <option value="px">px</option>
              <option value="%">%</option>
            </select>
          </span>
        </div>
      ))}

      <div className="flex flex-col gap-1">
        Size
        <span className="flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => set({ width: p.width, height: null })}
              className="h-8 rounded-md border border-slate-300 bg-white px-2 hover:bg-slate-100"
            >
              {p.label}
            </button>
          ))}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        Align
        <span className="flex gap-1">
          {(
            [
              ["left", AlignLeft, "Left (text wraps around)"],
              ["center", AlignCenter, "Centre"],
              ["right", AlignRight, "Right (text wraps around)"],
            ] as const
          ).map(([a, Icon, label]) => (
            <button
              key={a}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={img.align === a}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => set({ align: img.align === a ? null : a })}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white hover:bg-slate-100",
                img.align === a && "border-brand-500 bg-brand-50 text-brand-700",
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
          <button
            type="button"
            title="No alignment"
            aria-label="No alignment"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => set({ align: null })}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </span>
      </div>

      <RecordActionButton
        action="remove"
        type="button"
        title="Remove image"
        aria-label="Remove image"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().deleteSelection().run()}
      />
    </div>
  );
}
