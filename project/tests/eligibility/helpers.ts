import type { Eligibility, Scheme } from "@/lib/schema/scheme";

/** A valid scheme with only the given eligibility rules; everything else is filler. */
export function scheme(slug: string, eligibility: Eligibility = {}): Scheme {
  return {
    slug,
    name: { en: slug },
    level: "state",
    department: "Test department",
    categories: ["education"],
    summary: "Test scheme.",
    benefits: "Test benefit.",
    eligibility,
    eligibilityText: "Test rules.",
    documents: [],
    steps: [],
    mode: "online",
    sourceUrls: ["https://example.org/" + slug],
    lastVerified: "2026-11-28",
    reviewed: true,
  };
}
