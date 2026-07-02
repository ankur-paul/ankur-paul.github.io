// The user's profile (PLAN.md §3.2): the Eligibility fields from the user's side. It lives in the
// browser and fills in as the chat goes on, so every field is optional.
import { z } from "zod";
import {
  AreaSchema,
  GenderSchema,
  MaritalStatusSchema,
  SocialCategorySchema,
} from "./scheme";

export const ProfileSchema = z.object({
  age: z.int().nonnegative().optional(),
  gender: GenderSchema.optional(),
  district: z.string().optional(),
  area: AreaSchema.optional(),
  socialCategory: SocialCategorySchema.optional(),
  /** INR per year. */
  annualFamilyIncome: z.number().nonnegative().optional(),
  /** One value, e.g. farmer, student, labourer. */
  occupation: z.string().optional(),
  /** Highest level, e.g. class-10, class-12, ug, pg, iti. */
  education: z.string().optional(),
  disabilityPercent: z.number().min(0).max(100).optional(),
  bpl: z.boolean().optional(),
  landholdingAcres: z.number().nonnegative().optional(),
  maritalStatus: MaritalStatusSchema.optional(),
  punjabDomicile: z.boolean().optional(),
});
export type Profile = z.infer<typeof ProfileSchema>;
export type ProfileField = keyof Profile;
