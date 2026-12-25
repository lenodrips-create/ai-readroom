import "server-only";
import postgres, { type TransactionSql } from "postgres";

type Types = { bigint: number };
export type Tx = TransactionSql<Types>;

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
  return postgres(url, {
    prepare: false, // Required by Supabase's transaction pooler.
    max: Number(process.env.DB_POOL_MAX ?? 10),
    // Array types are built in. Looking them up needs a second connection in the middle of a transaction.
    fetch_types: false,
    idle_timeout: 20,
    connect_timeout: 10,
    types: { bigint: { to: 20, from: [20], parse: (v: string) => Number(v), serialize: (v: number) => String(v) } },
  });
}
// Reuse one pool across hot reloads in development.
const holder = globalThis as unknown as { readroomSql?: ReturnType<typeof connect> };
const pool = () => (holder.readroomSql ??= connect());

/** Runs queries as a visitor or signed-in user. Row-level security applies. Use this by default. */
export function asUser<T>(userId: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return pool().begin(async (tx) => {
    await tx`select set_config('request.jwt.claims', ${userId ? JSON.stringify({ sub: userId }) : ""}, true),
                    set_config('role', ${userId ? "authenticated" : "anon"}, true)`;
    return fn(tx as unknown as Tx);
  }) as Promise<T>;
}

/** Runs as the database owner, bypassing row-level security. Only for limits, search indexing and finding an administrator's email at sign-in. */
export function asSystem<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return pool().begin((tx) => fn(tx as unknown as Tx)) as Promise<T>;
}
