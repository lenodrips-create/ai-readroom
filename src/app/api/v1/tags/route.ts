import { listTags } from "@/server/articles";
import { endpoint, preflight, sendJson } from "@/server/http";

export const OPTIONS = preflight;
export const GET = (req: Request) => endpoint(req, async () => sendJson(req, { data: (await listTags(1000)).map((t) => ({ slug: t.slug, article_count: t.count })) }));
