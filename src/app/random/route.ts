import { articlePath } from "@/lib/site";
import { randomSlug } from "@/server/articles";

export const dynamic = "force-dynamic";
export async function GET() {
  const slug = await randomSlug();
  return new Response(null, { status: 307, headers: { location: slug ? articlePath(slug) : "/articles", "cache-control": "no-store" } });
}
