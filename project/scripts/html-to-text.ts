// Turns a fetched HTML page into plain text for the extraction prompt (T07).

/** Characters of source text sent to Claude per scheme, across all its URLs. */
export const MAX_SOURCE_CHARS = 60_000;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: "-",
  mdash: "-",
  hellip: "...",
  rupee: "₹",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

const BLOCK_TAGS =
  "address|article|aside|blockquote|br|dd|div|dl|dt|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|table|tbody|td|th|thead|tr|ul";

/**
 * Strips scripts, styles, comments and tags, decodes entities and collapses whitespace.
 * Block elements become line breaks so lists and table rows stay apart; runs of spaces become one space
 * and runs of blank lines become one line break.
 */
export function htmlToText(html: string): string {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|iframe)\b[\s\S]*?<\/\1\s*>/gi, " ")
    // Line breaks in HTML source are just spaces; only block elements break lines.
    .replace(/\s+/g, " ")
    .replace(new RegExp(`</?(?:${BLOCK_TAGS})\\b[^>]*>`, "gi"), "\n")
    .replace(/<[^>]*>/g, " ");
  return decodeEntities(text)
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n[\s]*/g, "\n")
    .trim();
}

/** Cuts text to `max` characters, marking the cut. */
export function capText(text: string, max = MAX_SOURCE_CHARS): string {
  if (text.length <= max) return text;
  const marker = "\n[... truncated]";
  return text.slice(0, max - marker.length) + marker;
}
