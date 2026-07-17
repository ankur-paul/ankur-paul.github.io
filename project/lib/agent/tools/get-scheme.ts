import { z } from "zod";
import type { Scheme } from "@/lib/schema/scheme";
import { defineTool, type ToolCtx } from "../types";

/** A reviewed scheme by slug, or an error the model can read and recover from. */
export async function findScheme(ctx: ToolCtx, slug: string): Promise<Scheme> {
  const scheme = (await ctx.schemes()).find((s) => s.slug === slug);
  if (!scheme) throw new Error(`no scheme with slug "${slug}"; use a slug from find_schemes or search_scheme_info`);
  return scheme;
}

export const getScheme = defineTool({
  def: {
    name: "get_scheme",
    description:
      "Get one scheme's full record: benefits, eligibility rules and wording, documents, steps, apply link and sources.",
    input: z.object({ slug: z.string() }),
  },
  async run({ slug }, ctx) {
    return findScheme(ctx, slug);
  },
});
