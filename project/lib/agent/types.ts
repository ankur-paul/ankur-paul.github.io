// Shared shapes for the agent loop, its tools and the /api/chat stream. PLAN.md §5.1, §5.4.
import type { z } from "zod";
import type { MatchStatus } from "@/lib/eligibility/match";
import type { Lang } from "@/lib/i18n/t";
import type { Provider, ToolDef, Usage } from "@/lib/llm";
import type { Profile, ProfileField } from "@/lib/schema/profile";
import type { Scheme } from "@/lib/schema/scheme";

/** One scheme card for the chat UI. */
export type SchemeCard = {
  slug: string;
  name: Scheme["name"];
  status: Exclude<MatchStatus, "not_eligible">;
  /** The benefit in one line. */
  benefit: string;
  missing: ProfileField[];
};

export type DocCheck = {
  slug: string;
  documents: { name: string; note?: string; have: boolean }[];
  /** Names of the documents the user didn't list. */
  missing: string[];
};

export type ErrorCode = "llm_unavailable" | "rate_limited" | "too_long" | "bad_request" | "internal";

/** What the client receives, one SSE event each. */
export type AgentEvent =
  | { type: "text"; delta: string }
  | { type: "profile"; profile: Profile }
  | { type: "schemes"; schemes: SchemeCard[]; nextQuestions: ProfileField[] }
  | ({ type: "docs" } & DocCheck)
  | { type: "error"; code: ErrorCode }
  | { type: "done"; provider: Provider; usage: Usage };

/** What a tool can see and do during one request. */
export type ToolCtx = {
  /** The profile as merged so far in this request; update_profile replaces it. */
  profile: Profile;
  lang: Lang;
  emit(e: AgentEvent): void;
  /** Every reviewed scheme, read from the DB at most once per request. */
  schemes(): Promise<Scheme[]>;
};

export type Tool<S extends z.ZodObject = z.ZodObject> = {
  def: ToolDef & { input: S };
  run(input: z.infer<S>, ctx: ToolCtx): Promise<unknown>;
};

/** Keeps the input type tied to the schema without spelling it twice. */
export const defineTool = <S extends z.ZodObject>(tool: Tool<S>): Tool<S> => tool;
