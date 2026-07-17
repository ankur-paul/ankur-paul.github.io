// A test persona (PLAN.md §8): a full profile plus the schemes it must and must not match. eval:match scores the
// eligibility engine with them; eval:chat (T22) replays `chatScript` through the agent.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { ProfileSchema } from "../lib/schema/profile";

export const PERSONAS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "personas");

export const PersonaSchema = z.strictObject({
  /** Equals the file name in eval/personas/. */
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  lang: z.enum(["en", "pa", "hi"]),
  /** One line, English, for the report. */
  description: z.string().min(1),
  profile: ProfileSchema,
  /** Slugs that must come out eligible or likely. */
  mustMatch: z.array(z.string()).min(1),
  /** Slugs that must not come out of rank() at all. */
  mustNotMatch: z.array(z.string()).min(1),
  /** 2-4 user turns in `lang` that reveal the profile in conversation. */
  chatScript: z.array(z.string().min(1)).min(2).max(4),
});
export type Persona = z.infer<typeof PersonaSchema>;

/** Every persona in `dir`, sorted by file name. Throws on a file that doesn't parse or whose id isn't its name. */
export function loadPersonas(dir: string = PERSONAS_DIR): Persona[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => {
      const file = path.join(dir, name);
      const result = PersonaSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
      if (!result.success) {
        const issues = result.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
        throw new Error(`${name}: ${issues.join("; ")}`);
      }
      if (result.data.id !== path.basename(name, ".json")) {
        throw new Error(`${name}: id "${result.data.id}" must equal the file name`);
      }
      return result.data;
    });
}
