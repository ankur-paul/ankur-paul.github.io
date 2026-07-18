import { z } from "zod";
import { defineTool, type DocCheck } from "../types";
import { findScheme } from "./get-scheme";

/** True when either name contains the other, ignoring case: "aadhaar" matches "Aadhaar card". */
const sameDoc = (required: string, have: string) => {
  const a = required.trim().toLowerCase();
  const b = have.trim().toLowerCase();
  return b.length > 0 && (a.includes(b) || b.includes(a));
};

export const checkDocuments = defineTool({
  def: {
    name: "check_documents",
    description:
      "Compare the documents a scheme needs with the ones the user says they have. Returns each required document marked have or missing.",
    input: z.object({
      slug: z.string(),
      have: z.array(z.string()).describe("Documents the user has, in English, e.g. aadhaar card, income certificate"),
    }),
  },
  async run({ slug, have }, ctx) {
    const scheme = await findScheme(ctx, slug);
    const documents = scheme.documents.map((d) => ({ ...d, have: have.some((h) => sameDoc(d.name, h)) }));
    const result: DocCheck = { slug, documents, missing: documents.filter((d) => !d.have).map((d) => d.name) };
    ctx.emit({ type: "docs", ...result });
    return result;
  },
});
