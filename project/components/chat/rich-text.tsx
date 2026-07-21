import type { ReactNode } from "react";

// The assistant writes plain text with a little Markdown: paragraphs, "-" or "1." lists, **bold** and links
// ([text](url) or a bare URL). This renders that much as React elements, never as HTML, so nothing in a reply
// can inject markup. Anything else shows as typed.

const LIST_ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/;
const INLINE =
  /\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"।])/g;

const LINK_CLASS = "break-words text-primary underline underline-offset-4";

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      out.push(<strong key={m.index}>{m[1]}</strong>);
    } else {
      const href = m[3] ?? m[4];
      out.push(
        <a key={m.index} href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          {m[2] ?? m[4]}
        </a>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block = { kind: "p"; lines: string[] } | { kind: "ul" | "ol"; items: string[]; start?: number };

/** Exported for tests. */
export function blocks(text: string): Block[] {
  const out: Block[] = [];
  let gap = false; // a blank line since the previous line
  for (const raw of text.split("\n")) {
    const line = raw.replace(/^#{1,6}\s+/, "").trimEnd();
    if (line.trim() === "") {
      gap = true;
      continue;
    }
    const current = out.at(-1);
    const item = LIST_ITEM.exec(line);
    if (item) {
      const kind = item[1] ? "ol" : "ul";
      // Models often put a blank line between items; that's still one list.
      if (current?.kind === kind) current.items.push(item[2]);
      else out.push({ kind, items: [item[2]], start: item[1] ? Number(item[1]) : undefined });
    } else if (current?.kind === "p" && !gap) {
      current.lines.push(line);
    } else {
      out.push({ kind: "p", lines: [line] });
    }
    gap = false;
  }
  return out;
}

export function RichText({ text }: { text: string }) {
  return blocks(text).map((block, i) => {
    if (block.kind === "p") {
      return (
        <p key={i} className="whitespace-pre-wrap">
          {block.lines.map((line, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {inline(line)}
            </span>
          ))}
        </p>
      );
    }
    const List = block.kind;
    return (
      <List
        key={i}
        start={block.start !== undefined && block.start !== 1 ? block.start : undefined}
        className={`flex flex-col gap-1 pl-6 ${List === "ol" ? "list-decimal" : "list-disc"}`}>
        {block.items.map((item, j) => (
          <li key={j}>{inline(item)}</li>
        ))}
      </List>
    );
  });
}
