const RICH_HTML_ALLOWED_TAGS = new Set([
  "a", "b", "blockquote", "br", "caption", "code", "div", "em", "figcaption", "figure",
  "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "li", "ol", "p", "pre",
  "s", "span", "strong", "sub", "sup", "table", "tbody", "td", "th", "thead", "tr", "u", "ul",
]);

const RICH_HTML_ALLOWED_ATTR = new Set([
  "alt", "class", "colspan", "dir", "height", "href", "lang", "loading", "rel", "rowspan", "src", "style", "target", "title", "width",
]);

const FORBIDDEN_BLOCK_TAGS_RE = /<(script|iframe|object|embed|applet|style|svg|math|form)\b[^<]*(?:(?!<\/\1>)<[^<]*)*<\/\1>/gi;
const FORBIDDEN_VOID_TAGS_RE = /<\/?(script|iframe|object|embed|applet|meta|link|base|form|svg|math|style)\b[^>]*>/gi;
const ALLOWED_URI_RE = /^(?:(?:https?|mailto|tel):|\/(?!\/|\\)|data:image\/(?:png|jpe?g|webp|avif|gif);base64,)/i;

function sanitizeTagAttributes(rawAttrs: string): string {
  if (!rawAttrs) return "";
  const attrRe = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const kept: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(rawAttrs)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    if (name.startsWith("on") || name.startsWith("data-")) continue;
    if (!RICH_HTML_ALLOWED_ATTR.has(name)) continue;
    if ((name === "href" || name === "src") && val && !ALLOWED_URI_RE.test(val.trim())) {
      continue;
    }
    if (name === "style" && /expression\s*\(|javascript:|url\s*\(/i.test(val)) {
      continue;
    }
    const escapedVal = val.replace(/"/g, "&quot;");
    kept.push(val ? `${name}="${escapedVal}"` : name);
  }
  return kept.length ? " " + kept.join(" ") : "";
}

/**
 * Pure-JS rich HTML sanitizer enforcing a strict tag/attribute allowlist and safe URL protocols.
 * Zero DOM/jsdom/ESM dependencies so Node 20 Vercel SSR, Edge Middleware, and browsers never fail.
 */
export function sanitizeRichHtml(rawHtml: unknown): string {
  const html = String(rawHtml ?? "");
  if (!html) return "";

  return html
    .replace(FORBIDDEN_BLOCK_TAGS_RE, "")
    .replace(FORBIDDEN_VOID_TAGS_RE, "")
    .replace(/<(\/?)([a-zA-Z0-9-]+)([^>]*)>/g, (match, slash, tagName, attrs) => {
      const tag = String(tagName).toLowerCase();
      if (!RICH_HTML_ALLOWED_TAGS.has(tag)) return "";
      if (slash) return `</${tag}>`;
      const isSelfClosing = /\/\s*$/.test(attrs);
      const cleanAttrs = sanitizeTagAttributes(attrs.replace(/\/\s*$/, ""));
      return `<${tag}${cleanAttrs}${isSelfClosing ? " /" : ""}>`;
    });
}
