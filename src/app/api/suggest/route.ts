import { endpoint, publicCache } from "@/server/http";
import { suggest } from "@/server/search";

/** Title suggestions for the search box. */
export const GET = (req: Request) => endpoint(req, async () => {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  return Response.json(q.length < 2 ? [] : await suggest(q), { headers: { "cache-control": publicCache } });
}, 240, "suggest");
