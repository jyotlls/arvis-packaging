import sanitizeHtml from "sanitize-html";

/**
 * SVG files are XML that can carry <script>, event handlers and external references, and a browser runs them
 * when the file is opened directly. Uploaded SVGs are therefore rebuilt from an allow-list of drawing elements
 * and presentation attributes before they are stored. Scripts, event handlers (on*), <foreignObject>, <style>,
 * <use>, <image> and external links are all dropped.
 */
const SVG_TAGS = [
  "svg", "g", "defs", "title", "desc", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon",
  "text", "tspan", "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "symbol",
];

const SVG_ATTRS = [
  "id", "class", "xmlns", "viewBox", "width", "height", "x", "y", "cx", "cy", "r", "rx", "ry", "x1", "y1", "x2", "y2",
  "d", "points", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit",
  "stroke-dasharray", "stroke-dashoffset", "opacity", "fill-opacity", "stroke-opacity", "fill-rule", "clip-rule",
  "transform", "gradientUnits", "gradientTransform", "spreadMethod", "offset", "stop-color", "stop-opacity", "fx", "fy",
  "preserveAspectRatio", "clip-path", "mask", "font-family", "font-size", "font-weight", "font-style", "text-anchor",
  "dominant-baseline", "letter-spacing", "patternUnits", "patternContentUnits", "patternTransform", "clipPathUnits",
  "maskUnits", "maskContentUnits", "dx", "dy", "version", "role", "aria-label", "aria-hidden", "focusable",
];

/** Returns clean SVG markup, or null when the input is not an SVG. */
export function sanitizeSvg(input: string): string | null {
  const clean = sanitizeHtml(input, {
    allowedTags: SVG_TAGS,
    allowedAttributes: { "*": SVG_ATTRS },
    // Keep the case of viewBox, linearGradient, clipPath ...
    parser: { xmlMode: true, lowerCaseTags: false, lowerCaseAttributeNames: false },
    allowedSchemes: [],
    allowProtocolRelative: false,
    // Any attribute value that tries to run or load something is dropped.
    transformTags: {},
    disallowedTagsMode: "discard",
  }).trim();

  if (!/^<svg[\s>]/i.test(clean)) return null;
  // Belt and braces: nothing script-like may survive in any attribute value.
  if (/(javascript:|data:text\/html|<script|\son\w+\s*=)/i.test(clean)) return null;
  return clean;
}
