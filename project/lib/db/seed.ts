// The pure part of `npm run seed`: which files get written. No database access, so it's unit-tested.
import { checkSchemeFile } from "../schema/scheme-file";
import type { Scheme } from "../schema/scheme";

export type SeedPlan = {
  /** Valid files to upsert, in the order given. */
  schemes: Scheme[];
  /** Valid files left out because `reviewed` is false and unreviewed files weren't allowed. */
  unreviewed: string[];
  /** Files that fail validation; the seed writes nothing while there are any. */
  invalid: { file: string; issues: string[] }[];
};

export function planSeed(
  files: string[],
  opts: { allowUnreviewed: boolean; schemesDir?: string },
): SeedPlan {
  const plan: SeedPlan = { schemes: [], unreviewed: [], invalid: [] };
  for (const file of files) {
    const check = checkSchemeFile(file, opts.schemesDir);
    if (!check.ok) plan.invalid.push({ file, issues: check.issues });
    else if (!check.scheme.reviewed && !opts.allowUnreviewed) plan.unreviewed.push(file);
    else plan.schemes.push(check.scheme);
  }
  return plan;
}
