// The one database handle. Scripts must import scripts/load-env first so DATABASE_URL is set.
import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL!);
