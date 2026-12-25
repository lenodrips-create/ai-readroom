import { asUser } from "@/server/db";
import { semanticEnabled } from "@/server/embeddings";
import { accountsEnabled } from "@/server/supabase";

export const dynamic = "force-dynamic";
export async function GET() {
  const features = { accounts: accountsEnabled, semantic_search: semanticEnabled };
  try {
    await asUser(null, (tx) => tx`select 1 from public.categories limit 1`);
    return Response.json({ status: "ok", ...features }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[readroom] health check failed", e);
    return Response.json({ status: "unavailable", ...features }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
