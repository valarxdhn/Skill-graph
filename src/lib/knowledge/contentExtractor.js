import { createHash } from "node:crypto";

export const MAX_RESPONSE_BYTES = 1_000_000;
export const MAX_SOURCE_CHARS = 4000;

export function hashContent(value) {
  return createHash("sha256").update(String(value || "")).digest("hex");
}

function decodeCodePoint(original, code, radix) {
  const point = Number.parseInt(code, radix);
  if (!Number.isInteger(point) || point < 0 || point > 0x10ffff) return original;
  return String.fromCodePoint(point);
}

export function decodeHtmlEntities(value) {
  return String(value || "")
    .replace(/&#x([0-9a-f]+);/gi, (entity, code) => decodeCodePoint(entity, code, 16))
    .replace(/&#(\d+);/g, (entity, code) => decodeCodePoint(entity, code, 10))
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

export function extractDocumentationText(html, maxChars = MAX_SOURCE_CHARS) {
  if (typeof html !== "string") return "";
  let content = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|nav|footer|header|aside|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
  const main = content.match(/<(main|article)\b[^>]*>([\s\S]*?)<\/\1\s*>/i);
  if (main) content = main[2];
  return decodeHtmlEntities(
    content
      .replace(/<\/(p|li|h[1-6]|pre|section|article|main|blockquote|tr)\s*>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n\s+/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxChars);
}

export function extractPlainText(text, maxChars = MAX_SOURCE_CHARS) {
  if (typeof text !== "string") return "";
  return text
    .replace(/```[\s\S]*?```/g, (block) => block.slice(0, 600))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxChars);
}
