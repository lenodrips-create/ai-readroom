// Supabase Edge Function: turns text into gte-small embeddings (384 numbers each).
// Deploy with `supabase functions deploy embed --no-verify-jwt`; the shared secret below protects it.
declare const Supabase: { ai: { Session: new (model: string) => { run(input: string, o: { mean_pool: boolean; normalize: boolean }): Promise<number[]> } } };
declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (req: Request) => Promise<Response>): void };

const session = new Supabase.ai.Session("gte-small");
const secret = Deno.env.get("EMBED_SECRET") ?? "";

async function matches(given: string) {
  const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([digest(given), digest(secret)]);
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]), 0) === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!secret || !(await matches(req.headers.get("x-embed-secret") ?? ""))) return new Response("Unauthorized", { status: 401 });
  const body = await req.json().catch(() => null);
  const input: unknown = body?.input;
  if (!Array.isArray(input) || input.length < 1 || input.length > 16 || input.some((t) => typeof t !== "string" || t.length > 8000)) {
    return Response.json({ error: "input must be 1 to 16 strings of up to 8,000 characters" }, { status: 400 });
  }
  const embeddings: number[][] = [];
  for (const text of input) embeddings.push(await session.run(text, { mean_pool: true, normalize: true }));
  return Response.json({ embeddings });
});
