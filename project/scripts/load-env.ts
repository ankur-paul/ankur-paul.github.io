// Every script imports this first, so `.env.local` is loaded the same way `next dev` loads it.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvConfig } from "@next/env";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
loadEnvConfig(projectDir, true, { info: () => {}, error: console.error });
