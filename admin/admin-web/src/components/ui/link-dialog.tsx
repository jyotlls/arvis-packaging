/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export interface LinkTarget {
  from: number;
  to: number;
  text: string;
  href: string;
  title: string;
  className: string;
  id: string;
  newTab: boolean;
  nofollow: boolean;
  isExisting: boolean;
}

/** Reads the link under the cursor / selection (extending to the whole link when the cursor is inside one). */
export function readLinkTarget(editor: Editor): LinkTarget {
  if (editor.isActive("link")) editor.chain().extendMarkRange("link").run();
  const { from, to } = editor.state.selection;
  const attrs = editor.getAttributes("link") as {
    href?: string;
    title?: string | null;
    class?: string | null;
    id?: string | null;
    target?: string | null;
    rel?: string | null;
  };
  return {
    from,
    to,
    text: editor.state.doc.textBetween(from, to, " "),
    href: attrs.href ?? "",
    title: attrs.title ?? "",
    className: attrs.class ?? "",
    id: attrs.id ?? "",
    newTab: attrs.target === "_blank",
    nofollow: /\bnofollow\b/i.test(attrs.rel ?? ""),
    isExisting: editor.isActive("link"),
  };
}

/** Classes the website turns into a CTA button (black, centred by default). */
const CTA_PRESETS: { label: string; classes: string[]; hint: string }[] = [
  { label: "Normal link", classes: [], hint: "Plain text link" },
  { label: "Button (centre)", classes: ["btn", "e-btn-green"], hint: "btn e-btn-green" },
  { label: "Button (left)", classes: ["btn", "e-btn-green", "e-btn-left"], hint: "btn e-btn-green e-btn-left" },
  { label: "Button (right)", classes: ["btn", "e-btn-green", "e-btn-right"], hint: "btn e-btn-green e-btn-right" },
];
const CTA_TOKENS = new Set(["btn", "e-btn-green", "e-btn-left", "e-btn-center", "e-btn-right"]);

/** Same class list with the button classes replaced by the chosen preset (other classes are kept). */
const withPreset = (current: string, preset: string[]) =>
  [...current.split(/\s+/).filter((c) => c && !CTA_TOKENS.has(c)), ...preset].join(" ");

const activePreset = (current: string) => {
  const set = new Set(current.split(/\s+/).filter(Boolean));
  const hasCta = set.has("btn") && set.has("e-btn-green");
  if (!hasCta) return 0;
  if (set.has("e-btn-left")) return 2;
  if (set.has("e-btn-right")) return 3;
  return 1;
};

const normalizeUrl = (raw: string) => {
  const v = raw.trim();
  if (!v) return "";
  // keep site paths, anchors, mailto: and tel: as typed; add https:// to bare domains
  if (/^(\/|#|mailto:|tel:|https?:\/\/)/i.test(v)) return v;
  return `https://${v}`;
};

/**
 * "Insert / edit link": link text, URL, title (tooltip), open in a new tab, nofollow, and remove.
 * Not a <form>: this dialog sits inside the page's own form, so Enter is handled by hand.
 */
export function LinkDialog({
  editor,
  target,
  onClose,
}: {
  editor: Editor;
  target: LinkTarget | null;
  onClose: () => void;
}) {
  return (
    <Modal open={target !== null} onClose={onClose} title={target?.isExisting ? "Edit link" : "Insert link"}>
      {target && <LinkFields editor={editor} target={target} onClose={onClose} />}
    </Modal>
  );
}

function LinkFields({
  editor,
  target,
  onClose,
}: {
  editor: Editor;
  target: LinkTarget;
  onClose: () => void;
}) {
  const [text, setText] = useState(target.text);
  const [href, setHref] = useState(target.href);
  const [title, setTitle] = useState(target.title);
  const [className, setClassName] = useState(target.className);
  const [idValue, setIdValue] = useState(target.id);
  const [newTab, setNewTab] = useState(target.newTab);
  const [nofollow, setNofollow] = useState(target.nofollow);
  const [error, setError] = useState<string>();

  const save = () => {
    const url = normalizeUrl(href);
    if (!url) return setError("Enter the link URL.");
    if (/^javascript:/i.test(url)) return setError("This kind of link is not allowed.");
    // class: space-separated names; id: a single name. Letters, digits, - and _ only (the server enforces the same).
    const classes = className.trim().split(/\s+/).filter(Boolean);
    if (classes.some((c) => !/^[A-Za-z_][\w-]{0,60}$/.test(c)))
      return setError("Class names may use letters, digits, - and _ only, and must not start with a digit.");
    const idTrim = idValue.trim();
    if (idTrim && !/^[A-Za-z][\w-]{0,60}$/.test(idTrim))
      return setError("ID may use letters, digits, - and _ only, and must start with a letter.");
    const label = text.trim() || url;
    const attrs = {
      href: url,
      title: title.trim() || null,
      class: classes.join(" ") || null,
      id: idTrim || null,
      target: newTab ? "_blank" : null,
      rel: [newTab ? "noopener noreferrer" : "", nofollow ? "nofollow" : ""].filter(Boolean).join(" ") || null,
    };
    const { from, to } = target;
    const chain = editor.chain().focus();
    if (from === to || label !== target.text) {
      // New link, or the link text was edited: write the text with the link on it.
      chain
        .insertContentAt({ from, to }, { type: "text", text: label, marks: [{ type: "link", attrs }] })
        .run();
    } else {
      chain.setTextSelection({ from, to }).setLink(attrs).run();
    }
    onClose();
  };

  const remove = () => {
    editor.chain().focus().setTextSelection({ from: target.from, to: target.to }).unsetLink().run();
    onClose();
  };

  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    }
  };

  return (
    <div className="space-y-4" onKeyDown={onEnter}>
      <Field label="Link text (the words people click)">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Read our packing guide" />
      </Field>
      <Field label="URL" error={error}>
        <Input
          value={href}
          autoFocus
          onChange={(e) => {
            setHref(e.target.value);
            setError(undefined);
          }}
          placeholder="https://example.com, /contact, mailto:… or tel:…"
        />
      </Field>
      <Field label="Title (tooltip shown on hover, optional)">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </Field>

      <div className="space-y-2 rounded-md border border-slate-200 bg-white p-3">
        <p className="text-sm font-medium text-slate-700">Link style</p>
        <div className="flex flex-wrap gap-2">
          {CTA_PRESETS.map((p, i) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={activePreset(className) === i}
              onClick={() => setClassName(withPreset(className, p.classes))}
              className={
                "rounded-md border px-3 py-1.5 text-sm transition-colors " +
                (activePreset(className) === i
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50")
              }
            >
              {p.label}
            </button>
          ))}
        </div>
        <ul className="space-y-0.5 text-xs text-slate-500">
          <li>
            <code>btn e-btn-green</code> — black CTA button, centred (no extra class needed)
          </li>
          <li>
            <code>btn e-btn-green e-btn-left</code> — button aligned left
          </li>
          <li>
            <code>btn e-btn-green e-btn-right</code> — button aligned right
          </li>
        </ul>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CSS class (optional)">
          <Input
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g. btn btn-primary"
            maxLength={200}
          />
        </Field>
        <Field label="ID (optional)">
          <Input
            value={idValue}
            onChange={(e) => setIdValue(e.target.value)}
            placeholder="e.g. download-link"
            maxLength={60}
          />
        </Field>
      </div>

      <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} />
          Open in a new tab (<code>target="_blank"</code>)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={nofollow} onChange={(e) => setNofollow(e.target.checked)} />
          Add <code>rel="nofollow"</code> (tell search engines not to follow this link)
        </label>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div>
          {target.isExisting && (
            <Button type="button" variant="secondary" onClick={remove}>
              Remove link
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={save}>
            {target.isExisting ? "Update link" : "Insert link"}
          </Button>
        </div>
      </div>
    </div>
  );
}
