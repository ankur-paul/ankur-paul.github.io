// The scheme file contract (PLAN.md §3.1). T07 turns SchemeSchema into a JSON schema for Claude's
// structured output, so keep to things z.toJSONSchema() converts: no transforms, no refinements.
// Checks that need more than the schema (slug equals file name) live in scripts/validate.ts.
import { z } from "zod";

export const SCHEME_CATEGORIES = [
  "education",
  "pension",
  "health",
  "agriculture",
  "women_child",
  "housing_food",
  "jobs_loans",
] as const;
export const SchemeCategorySchema = z.enum(SCHEME_CATEGORIES);
export type SchemeCategory = z.infer<typeof SchemeCategorySchema>;

export const SOCIAL_CATEGORIES = ["SC", "ST", "BC", "OBC", "General", "EWS", "Minority"] as const;
export const SocialCategorySchema = z.enum(SOCIAL_CATEGORIES);
export type SocialCategory = z.infer<typeof SocialCategorySchema>;

export const GENDERS = ["male", "female", "transgender"] as const;
export const GenderSchema = z.enum(GENDERS);
export type Gender = z.infer<typeof GenderSchema>;

export const AREAS = ["rural", "urban"] as const;
export const AreaSchema = z.enum(AREAS);
export type Area = z.infer<typeof AreaSchema>;

export const MARITAL_STATUSES = ["widow", "divorcee", "unmarried", "married"] as const;
export const MaritalStatusSchema = z.enum(MARITAL_STATUSES);
export type MaritalStatus = z.infer<typeof MaritalStatusSchema>;

export const LEVELS = ["central", "state"] as const;
export const MODES = ["online", "offline", "both"] as const;

/** Every field optional; a missing field means the scheme doesn't state that rule. */
export const EligibilitySchema = z.strictObject({
  age: z
    .strictObject({
      min: z.int().nonnegative().optional(),
      max: z.int().nonnegative().optional(),
    })
    .optional(),
  gender: z.array(GenderSchema).optional(),
  socialCategory: z.array(SocialCategorySchema).optional(),
  /** INR per year. */
  maxAnnualFamilyIncome: z.number().nonnegative().optional(),
  /** Vocabulary in PLAN.md §3.2: farmer, tenant-farmer, student, labourer, ... */
  occupation: z.array(z.string()).optional(),
  /** Every level covered, vocabulary in PLAN.md §3.2: class-9, class-10, ug, pg, iti, ... */
  education: z.array(z.string()).optional(),
  punjabDomicile: z.boolean().optional(),
  area: z.array(AreaSchema).optional(),
  minDisabilityPercent: z.number().min(0).max(100).optional(),
  bpl: z.boolean().optional(),
  maxLandholdingAcres: z.number().nonnegative().optional(),
  maritalStatus: z.array(MaritalStatusSchema).optional(),
  /** Conditions too odd for the fields above. */
  notes: z.string().optional(),
});
export type Eligibility = z.infer<typeof EligibilitySchema>;

export const SchemeSchema = z.strictObject({
  /** Lowercase words joined by hyphens; equals the file name in data/schemes/. */
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  /** Official spellings only. */
  name: z.strictObject({
    en: z.string().min(1),
    pa: z.string().min(1).optional(),
    hi: z.string().min(1).optional(),
  }),
  level: z.enum(LEVELS),
  department: z.string().min(1),
  categories: z.array(SchemeCategorySchema).min(1),
  /** 2-3 lines, English. */
  summary: z.string().min(1),
  /** What the person gets. */
  benefits: z.string().min(1),
  eligibility: EligibilitySchema,
  /** The original wording, for RAG and display. */
  eligibilityText: z.string().min(1),
  documents: z.array(z.strictObject({ name: z.string().min(1), note: z.string().optional() })),
  steps: z.array(z.string().min(1)),
  mode: z.enum(MODES),
  applyUrl: z.url().optional(),
  sourceUrls: z.array(z.url()).min(1),
  /** ISO date, YYYY-MM-DD. */
  lastVerified: z.iso.date(),
  /** Set to true by hand after checking the file against its sources. */
  reviewed: z.boolean(),
});
export type Scheme = z.infer<typeof SchemeSchema>;
