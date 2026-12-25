import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { vector } from "@electric-sql/pglite-pgvector";

export async function createTestDb() {
  const db = await PGlite.create({ extensions: { vector, pg_trgm } });
  await db.exec(readFileSync("supabase/local/bootstrap.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  }
  return db;
}

export type Actor = string | null;

/** Runs a query the way the app does: as a restricted role, with the user's id in the JWT claims. */
export async function as<T = Record<string, unknown>>(db: PGlite, actor: Actor, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [actor ? JSON.stringify({ sub: actor }) : ""]);
    await tx.exec(`set local role ${actor ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}
