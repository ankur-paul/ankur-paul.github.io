// How each profile field is shown and edited in the "Your details" sheet. Labels live under `profile.*` in
// messages/*.json; the vocabularies are PLAN.md §3.2.
import { t, type Lang } from "@/lib/i18n/t";
import { ProfileSchema, type Profile, type ProfileField } from "@/lib/schema/profile";
import { AREAS, GENDERS, MARITAL_STATUSES, SOCIAL_CATEGORIES } from "@/lib/schema/scheme";

export const PROFILE_FIELDS = ProfileSchema.keyof().options;

export const EDUCATION_LEVELS = [
  "none",
  "pre-primary",
  ...Array.from({ length: 12 }, (_, i) => `class-${i + 1}`),
  "iti",
  "diploma",
  "ug",
  "pg",
  "phd",
];

export const OCCUPATIONS = [
  "farmer",
  "tenant-farmer",
  "sharecropper",
  "agricultural-labourer",
  "labourer",
  "street-vendor",
  "student",
  "homemaker",
  "salaried",
  "self-employed",
  "unemployed",
  "retired",
  // PM Vishwakarma trades
  "armourer",
  "barber",
  "basket-maker",
  "blacksmith",
  "boat-maker",
  "carpenter",
  "cobbler",
  "fishing-net-maker",
  "garland-maker",
  "goldsmith",
  "locksmith",
  "mason",
  "potter",
  "sculptor",
  "stone-breaker",
  "tailor",
  "tool-kit-maker",
  "toy-maker",
  "washerman",
];

export type FieldKind =
  | { kind: "number"; integer?: boolean }
  | { kind: "text" }
  | { kind: "boolean" }
  | { kind: "choice"; options: readonly string[] };

export const FIELD_KINDS: Record<ProfileField, FieldKind> = {
  age: { kind: "number", integer: true },
  gender: { kind: "choice", options: GENDERS },
  district: { kind: "text" },
  area: { kind: "choice", options: AREAS },
  socialCategory: { kind: "choice", options: SOCIAL_CATEGORIES },
  annualFamilyIncome: { kind: "number", integer: true },
  occupation: { kind: "choice", options: OCCUPATIONS },
  education: { kind: "choice", options: EDUCATION_LEVELS },
  disabilityPercent: { kind: "number" },
  bpl: { kind: "boolean" },
  landholdingAcres: { kind: "number" },
  maritalStatus: { kind: "choice", options: MARITAL_STATUSES },
  punjabDomicile: { kind: "boolean" },
};

const NUMBER_LOCALE = "en-IN"; // Indian digit grouping (1,20,000), Latin digits in every language

export const fieldLabel = (lang: Lang, field: ProfileField) => t(lang, `profile.fields.${field}`);

/** A value from a field's vocabulary in the UI language; an unknown value is shown as written. */
export function choiceLabel(lang: Lang, field: ProfileField, value: string): string {
  const classN = field === "education" && /^class-(\d+)$/.exec(value);
  if (classN) return t(lang, "profile.education.class", { n: classN[1] });
  const key = `profile.${field}.${value}`;
  const label = t(lang, key);
  return label === key ? value.replace(/-/g, " ") : label;
}

/** A stored value as the user reads it: "₹1,20,000", "2.5 acres", "Yes", "SC (Scheduled Caste)". */
export function formatValue(lang: Lang, field: ProfileField, value: NonNullable<Profile[ProfileField]>): string {
  if (typeof value === "boolean") return t(lang, value ? "profile.yes" : "profile.no");
  if (typeof value === "number") {
    const n = value.toLocaleString(NUMBER_LOCALE);
    if (field === "annualFamilyIncome") return `₹${n}`;
    if (field === "landholdingAcres") return t(lang, "profile.acres", { n });
    if (field === "disabilityPercent") return t(lang, "profile.percent", { n });
    return n;
  }
  return FIELD_KINDS[field].kind === "choice" ? choiceLabel(lang, field, value) : value;
}

/**
 * Turns what the user typed or picked into the stored value, checked against ProfileSchema.
 * Returns undefined when it isn't valid for the field.
 */
export function parseInput(field: ProfileField, raw: string): Profile[ProfileField] | undefined {
  const text = raw.trim();
  if (text === "") return undefined;
  const kind = FIELD_KINDS[field];
  let value: unknown = text;
  if (kind.kind === "number") {
    value = Number(text.replace(/,/g, ""));
    if (!Number.isFinite(value)) return undefined;
  } else if (kind.kind === "boolean") {
    value = text === "true";
  }
  const parsed = ProfileSchema.shape[field].safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

/** The value as the edit control's starting text. */
export const inputValue = (value: Profile[ProfileField]): string => (value === undefined ? "" : String(value));
