// Reports which required env vars are set. Never prints their values.
import "./load-env";

export const REQUIRED_ENV = ["ANTHROPIC_API_KEY", "GEMINI_API_KEY", "DATABASE_URL", "IP_HASH_SALT"] as const;

const missing = REQUIRED_ENV.filter((name) => !process.env[name]?.trim());
for (const name of REQUIRED_ENV) {
  console.log(`${missing.includes(name) ? "missing" : "present"}  ${name}`);
}
if (missing.length > 0) {
  console.error(`\n${missing.length} missing. Copy .env.example to .env.local and fill them in.`);
  process.exit(1);
}
