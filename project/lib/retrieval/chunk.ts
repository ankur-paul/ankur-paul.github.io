// Split a scheme into the text chunks that get embedded into scheme_chunks. PLAN.md §3.3. Pure: no I/O.
import type { Scheme } from "@/lib/schema/scheme";

export type ChunkSection = "summary" | "eligibility" | "documents" | "steps";
export type Chunk = { section: ChunkSection; ord: number; content: string };

/** Longest chunk, prefix included. Gemini's embedding limit is far above this; it keeps chunks focused. */
export const MAX_CHUNK_CHARS = 1500;

const LABELS: Record<ChunkSection, string> = {
  summary: "Summary and benefits",
  eligibility: "Eligibility",
  documents: "Documents needed",
  steps: "How to apply",
};

/**
 * One or more chunks per section, in section order. Every chunk starts with the scheme's English name and the
 * section label, so a chunk still says what it's about after it's pulled out of context. Sections with no text
 * (no documents listed, say) give no chunks.
 */
export function chunkScheme(s: Scheme): Chunk[] {
  const bodies: Record<ChunkSection, string> = {
    summary: [s.summary, `Benefits: ${s.benefits}`].join("\n\n"),
    eligibility: [s.eligibilityText, s.eligibility.notes].filter(Boolean).join("\n\n"),
    documents: s.documents.map((d) => `- ${d.name}${d.note ? `: ${d.note}` : ""}`).join("\n"),
    steps: s.steps.map((step, i) => `${i + 1}. ${step}`).join("\n"),
  };

  const chunks: Chunk[] = [];
  for (const section of Object.keys(LABELS) as ChunkSection[]) {
    const body = bodies[section].trim();
    if (!body) continue;
    const prefix = `${s.name.en} — ${LABELS[section]}\n\n`;
    splitText(body, MAX_CHUNK_CHARS - prefix.length).forEach((part, ord) =>
      chunks.push({ section, ord, content: prefix + part }),
    );
  }
  return chunks;
}

/**
 * Packs the text into pieces of at most `max` chars, breaking between paragraphs or list lines where it can,
 * then between sentences, and mid-text only for a sentence longer than `max`.
 */
export function splitText(text: string, max: number): string[] {
  if (text.length <= max) return [text];

  // Units with the separator that joins each to the one before it: "\n\n" between paragraphs, "\n" between
  // lines, " " between the sentences of a line too long to keep whole.
  const units: { text: string; sep: string }[] = [];
  for (const paragraph of text.split(/\n\s*\n/)) {
    const lines = paragraph.split("\n").filter((line) => line.trim());
    lines.forEach((line, i) => {
      const parts = line.length <= max ? [line] : splitLongLine(line, max);
      parts.forEach((part, j) => units.push({ text: part, sep: j > 0 ? " " : i > 0 ? "\n" : "\n\n" }));
    });
  }

  const pieces: string[] = [];
  let current = "";
  for (const unit of units) {
    if (current && current.length + unit.sep.length + unit.text.length <= max) {
      current += unit.sep + unit.text;
    } else {
      if (current) pieces.push(current);
      current = unit.text;
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

/** Sentences of a line too long to keep whole, each hard-cut to `max` if it is still too long. */
function splitLongLine(line: string, max: number): string[] {
  const sentences = line.match(/[^.!?।]+[.!?।]+["')\]]*\s*|[^.!?।]+$/g) ?? [line];
  return sentences
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => {
      const cuts: string[] = [];
      for (let i = 0; i < s.length; i += max) cuts.push(s.slice(i, i + max));
      return cuts;
    });
}
