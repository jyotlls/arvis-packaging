import Image from "@tiptap/extension-image";

export type ImageAlign = "left" | "center" | "right";
const ALIGNS: ImageAlign[] = ["left", "center", "right"];
const SIZE = /^\d{1,4}(\.\d+)?(px|%)$/;

/** "320" -> "320px"; "50%" stays; anything else -> null. */
const cssSize = (v: unknown): string | null => {
  if (v == null || v === "") return null;
  const s = /^\d+(\.\d+)?$/.test(String(v)) ? `${v}px` : String(v);
  return SIZE.test(s) ? s : null;
};

/**
 * Image with editable width / height (px or %) and left / centre / right alignment.
 * Saved as `style="width:…;height:…"` and `class="img-left|img-center|img-right"`; the API's sanitizer
 * allows exactly those, and the website styles the classes.
 */
export const ImageWithOptions = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el: HTMLElement) => cssSize(el.style.width || el.getAttribute("width")),
        renderHTML: (attrs: Record<string, unknown>) => {
          const w = cssSize(attrs.width);
          return w ? { style: `width:${w}` } : {};
        },
      },
      height: {
        default: null,
        parseHTML: (el: HTMLElement) => cssSize(el.style.height || el.getAttribute("height")),
        renderHTML: (attrs: Record<string, unknown>) => {
          const h = cssSize(attrs.height);
          return h ? { style: `height:${h}` } : {};
        },
      },
      align: {
        default: null,
        parseHTML: (el: HTMLElement) =>
          ALIGNS.find((a) => el.classList.contains(`img-${a}`)) ?? null,
        renderHTML: (attrs: Record<string, unknown>) =>
          ALIGNS.includes(attrs.align as ImageAlign)
            ? { class: `img-${attrs.align as string}` }
            : {},
      },
    };
  },
});
