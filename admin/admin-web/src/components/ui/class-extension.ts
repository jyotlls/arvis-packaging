import { Extension, Mark, mergeAttributes } from "@tiptap/react";

/** Keeps only plain class names (letters, digits, - and _), the same rule the API applies. */
export const cleanClass = (raw: string | null | undefined): string | null => {
  const ok = (raw ?? "")
    .split(/\s+/)
    .filter((c) => /^[A-Za-z_][\w-]{0,60}$/.test(c));
  return ok.length ? ok.join(" ") : null;
};

const classAttribute = {
  default: null,
  parseHTML: (el: HTMLElement) => cleanClass(el.getAttribute("class")),
  renderHTML: (attrs: Record<string, unknown>) =>
    typeof attrs.class === "string" && attrs.class ? { class: attrs.class } : {},
};

/**
 * Keeps a `class` on paragraphs, headings, quotes, lists and tables when HTML is pasted or typed in the
 * source view, e.g. <p class="evt-note">. (Links and images have their own class handling.)
 */
export const BlockClass = Extension.create({
  name: "blockClass",
  addGlobalAttributes() {
    return [
      {
        types: [
          "paragraph",
          "heading",
          "blockquote",
          "bulletList",
          "orderedList",
          "listItem",
          "codeBlock",
          "table",
          "tableRow",
          "tableHeader",
          "tableCell",
        ],
        attributes: { class: classAttribute },
      },
    ];
  },
});

/** <span class="…">: the editor has no span of its own, so a span is only kept when it carries a class. */
export const SpanClass = Mark.create({
  name: "spanClass",
  priority: 90,
  addAttributes() {
    return { class: classAttribute };
  },
  parseHTML() {
    return [
      {
        tag: "span",
        getAttrs: (el) => (cleanClass((el as HTMLElement).getAttribute("class")) ? null : false),
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});
