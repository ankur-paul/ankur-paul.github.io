import { z } from "zod";
import { searchChunks } from "@/lib/retrieval/search";
import { defineTool } from "../types";

export const searchSchemeInfo = defineTool({
  def: {
    name: "search_scheme_info",
    description:
      "Search the scheme texts (summary, eligibility, benefits, documents, steps) for a question. Returns the closest passages with their source links. Pass slug to search one scheme only.",
    input: z.object({
      query: z.string().describe("The question, in any language"),
      slug: z.string().optional().describe("Limit the search to this scheme"),
    }),
  },
  async run({ query, slug }, ctx) {
    const [hits, schemes] = await Promise.all([searchChunks(query, { slug }), ctx.schemes()]);
    // Only reviewed schemes; locally the DB can also hold unreviewed ones.
    const reviewed = new Set(schemes.map((s) => s.slug));
    const results = hits
      .filter((h) => reviewed.has(h.slug))
      .map((h) => ({
        slug: h.slug,
        section: h.section,
        content: h.content,
        score: Math.round(h.score * 100) / 100,
        sourceUrls: h.sourceUrls,
      }));
    return results.length > 0 ? { results } : { results, note: "Nothing found for this question." };
  },
});
