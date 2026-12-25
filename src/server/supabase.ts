import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
export const accountsEnabled = Boolean(url && key);

export async function supabase() {
  if (!url || !key) throw new Error("Supabase is not configured. See .env.example.");
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        // Pages cannot set cookies; src/proxy.ts refreshes the session for them.
        try { all.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
      },
    },
  });
}
