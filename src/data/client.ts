import { createClient } from "@supabase/supabase-js";
import { AppError } from "./errors";
import { inBrowser } from "./store";

// Both values are public by design and end up in the page. The database's own rules protect the data.
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);

const connect = () => createClient(url!, key!, { auth: { flowType: "pkce", persistSession: inBrowser, autoRefreshToken: inBrowser, detectSessionInUrl: false } });
let client: ReturnType<typeof connect> | undefined;
export function supabase() {
  if (!configured) throw new Error("Supabase is not configured. See .env.example.");
  return client ??= connect();
}

/** JSON has no dates. Every date the read functions return has a name ending in "At". */
export function reviveDates<T>(value: unknown): T {
  if (Array.isArray(value)) return value.map((v) => reviveDates(v)) as T;
  if (!value || typeof value !== "object") return value as T;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k.endsWith("At") && typeof v === "string" ? new Date(v) : reviveDates(v)])) as T;
}

/** Calls a database function as the visitor or the signed-in member. */
export async function rpc<T = null>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase().rpc(name, args);
  if (error) throw new AppError(error.message);
  return reviveDates<T>(data);
}
