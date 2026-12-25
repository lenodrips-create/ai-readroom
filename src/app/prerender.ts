import "server-only";
import { configured } from "@/data/client";
import { NotFound } from "@/data/viewer";
import type { View } from "@/views/view";

/** Runs a view while the site is being built. Without Supabase settings, as in the public checks, pages load in the browser only. */
export async function prerender(view: View, params: Record<string, string> = {}) {
  if (!configured) return undefined;
  try { return await view({ params, search: {} }); }
  catch (e) { if (e instanceof NotFound) return undefined; throw e; }
}
/** The addresses to build. A static export refuses an empty list, so an unused name stands in for one. */
export async function paths<K extends string>(key: K, list: () => Promise<string[]>) {
  const found = configured ? await list() : [];
  return (found.length ? found : ["none"]).map((v) => ({ [key]: v }) as Record<K, string>);
}
