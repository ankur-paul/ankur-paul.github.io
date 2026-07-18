import { z } from "zod";
import { nextQuestions } from "@/lib/eligibility/next-questions";
import { rank } from "@/lib/eligibility/rank";
import { SchemeCategorySchema } from "@/lib/schema/scheme";
import { defineTool, type SchemeCard } from "../types";

export const TOP_N = 6;
const MAX_BENEFIT = 160;

/** The first sentence of the benefits text, cut to MAX_BENEFIT characters. */
export function oneLine(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  // A full stop ends the sentence unless it closes "Rs." or comes before a digit ("Rs. 3,000").
  const sentence = flat.match(/^.+?(?<!\bRs)[.!?।](?=\s+\D|$)/i)?.[0] ?? flat;
  return sentence.length <= MAX_BENEFIT ? sentence : `${sentence.slice(0, MAX_BENEFIT - 1).trimEnd()}…`;
}

export const findSchemes = defineTool({
  def: {
    name: "find_schemes",
    description:
      "Match the saved profile against every scheme. Returns the best matches (status, rules met, missing details, links) and nextQuestions: the details worth asking for next. Call it after update_profile.",
    input: z.object({ category: SchemeCategorySchema.optional().describe("Only schemes in this category") }),
  },
  async run({ category }, ctx) {
    const pool = (await ctx.schemes()).filter((s) => !category || s.categories.includes(category));
    const ranked = rank(ctx.profile, pool);
    const top = ranked.slice(0, TOP_N);
    const questions = nextQuestions(ctx.profile, ranked);

    const cards: SchemeCard[] = top.map((m) => ({
      slug: m.scheme.slug,
      name: m.scheme.name,
      status: m.status as SchemeCard["status"],
      benefit: oneLine(m.scheme.benefits),
      missing: m.missing,
    }));
    ctx.emit({ type: "schemes", schemes: cards, nextQuestions: questions });

    return {
      totalMatches: ranked.length,
      matches: top.map((m) => ({
        slug: m.scheme.slug,
        name: m.scheme.name,
        status: m.status,
        benefits: m.scheme.benefits,
        rulesMet: m.checks.filter((c) => c.ok === true).map((c) => c.field),
        missing: m.missing,
        otherConditions: m.scheme.eligibility.notes,
        applyUrl: m.scheme.applyUrl,
        sourceUrls: m.scheme.sourceUrls,
      })),
      nextQuestions: questions,
    };
  },
});
