// Creates every table (lib/db/schema.sql). Safe to re-run.
//   npm run db:migrate
import "./load-env";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sql } from "../lib/db/client";

const schemaFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../lib/db/schema.sql");

// Neon's HTTP driver runs one statement per query, so split the file. Comments go first so a `;` in one
// can't cut a statement.
const statements = readFileSync(schemaFile, "utf8")
  .replace(/--.*$/gm, "")
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

async function main() {
  for (const statement of statements) {
    await sql.query(statement);
    console.log(`ok  ${statement.split("\n")[0]}`);
  }
  console.log(`\n${statements.length} statement(s) applied`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
