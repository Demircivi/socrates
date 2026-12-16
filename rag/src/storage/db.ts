import { drizzle } from "drizzle-orm/postgres-js";
import { databaseUrl } from "../env";

if (!databaseUrl) {
  throw new Error("RAG_DATABASE_URL is not set; see .env.example");
}

/** The one database handle; it connects on the first query. */
export const db = drizzle({
  connection: {
    url: databaseUrl,
    // ParadeDB otherwise prints a speed hint for every keyword search.
    connection: { "paradedb.planner_warnings": "off" },
  },
});

/** A process cannot end while the database is still connected. */
export async function closeDatabase(): Promise<void> {
  await db.$client.end();
}
