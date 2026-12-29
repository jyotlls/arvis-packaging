import { slugify } from "../zod";

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
  children?: TocItem[];
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m])
    .replace(/\s+/g, " ")
    .trim();

const TAG_RE = /<(\/?)(table|iframe|h2|h3)\b([^>]*)>/gi;

/**
 * Expects sanitised HTML. Adds `id` attributes to h2/h3 headings and returns the outline.
 * Headings nested in tables or iframes are ignored.
 */
export function buildToc(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  let out = "";
  let last = 0;
  let skipDepth = 0;
  let open: {
    level: 2 | 3;
    attrs: string;
    start: number;
    innerStart: number;
  } | null = null;

  const uniqueId = (text: string) => {
    const base = slugify(text) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };

  for (const m of html.matchAll(TAG_RE)) {
    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();
    const index = m.index;

    if (tag === "table" || tag === "iframe") {
      skipDepth = Math.max(0, skipDepth + (closing ? -1 : 1));
      continue;
    }
    if (skipDepth > 0) continue;

    if (!closing) {
      open = {
        level: tag === "h2" ? 2 : 3,
        attrs: m[3].replace(/\sid\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ""),
        start: index,
        innerStart: index + m[0].length,
      };
      continue;
    }
    if (!open || open.level !== (tag === "h2" ? 2 : 3)) continue;

    const text = plainText(html.slice(open.innerStart, index));
    if (text) {
      const id = uniqueId(text);
      out += html.slice(last, open.start);
      out += `<h${open.level}${open.attrs} id="${id}">`;
      out += html.slice(open.innerStart, index + m[0].length);
      last = index + m[0].length;

      const item: TocItem = { id, text, level: open.level };
      const parent = toc[toc.length - 1];
      if (open.level === 3 && parent?.level === 2) {
        (parent.children ??= []).push(item);
      } else {
        if (open.level === 2) item.children = [];
        toc.push(item);
      }
    }
    open = null;
  }
  out += html.slice(last);
  return { html: out, toc };
}
