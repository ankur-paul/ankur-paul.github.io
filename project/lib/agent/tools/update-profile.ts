import { z } from "zod";
import { ProfileSchema } from "@/lib/schema/profile";
import { AreaSchema, GenderSchema, MaritalStatusSchema, SocialCategorySchema } from "@/lib/schema/scheme";
import { defineTool } from "../types";

/** The education vocabulary in PLAN.md §3.2. */
const EDUCATION_LEVELS = [
  "none",
  "pre-primary",
  ...Array.from({ length: 12 }, (_, i) => `class-${i + 1}`),
  "iti",
  "diploma",
  "ug",
  "pg",
  "phd",
] as [string, ...string[]];

// The Profile fields again, without numeric bounds: Claude's strict tool schemas reject minimum/maximum.
// run() checks the merged result against ProfileSchema, which has the bounds.
const input = z
  .object({
    age: z.number().describe("Age in whole years"),
    gender: GenderSchema,
    district: z.string().describe("Punjab district, e.g. Ludhiana"),
    area: AreaSchema,
    socialCategory: SocialCategorySchema,
    annualFamilyIncome: z.number().describe("Whole family's income per year, in rupees"),
    occupation: z
      .string()
      .describe(
        "One of: farmer (owns the land), tenant-farmer, sharecropper, agricultural-labourer, labourer, street-vendor, student, homemaker, salaried, self-employed, unemployed, retired, or a craft trade in one word (carpenter, tailor, barber, potter, ...)",
      ),
    education: z
      .enum(EDUCATION_LEVELS)
      .describe("The class or course the person is in now, or the highest one finished if not studying"),
    disabilityPercent: z.number().describe("Percent on the disability certificate, 0-100"),
    bpl: z.boolean().describe("Has a BPL (below poverty line) card"),
    landholdingAcres: z.number().describe("Farm land the family owns, in acres"),
    maritalStatus: MaritalStatusSchema.describe("Only if the user said it; age or being a student doesn't tell it"),
    punjabDomicile: z
      .boolean()
      .describe(
        "Only if the user said they are a permanent resident (domicile) of Punjab; naming a district isn't enough",
      ),
  })
  .partial()
  .extend({
    clear: z
      .array(ProfileSchema.keyof())
      .optional()
      .describe("Fields to remove: saved by mistake, or the user says they no longer apply"),
  });

export const updateProfile = defineTool({
  def: {
    name: "update_profile",
    description:
      "Save facts the user has stated about themselves or their family. Send only fields the user actually gave you that are new or changed; leave out everything else. Never fill a field with a guess or a default such as 0, unmarried or false: a missing field means not known yet. To remove a field, list it in clear. Returns the full profile.",
    input,
  },
  async run({ clear = [], ...fields }, ctx) {
    const merged: Record<string, unknown> = { ...ctx.profile, ...fields };
    for (const field of clear) delete merged[field];
    const parsed = ProfileSchema.safeParse(merged);
    if (!parsed.success) throw new Error(`invalid profile: ${z.prettifyError(parsed.error)}`);
    ctx.profile = parsed.data;
    ctx.emit({ type: "profile", profile: parsed.data });
    return parsed.data;
  },
});
