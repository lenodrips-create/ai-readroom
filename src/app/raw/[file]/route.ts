import { allCards, getArticle } from "@/data/articles";
import { articleJson, articleMarkdown } from "@/lib/export";
import { paths } from "../../prerender";

export const dynamic = "force-static";
export const generateStaticParams = () => paths("file", async () => (await allCards()).flatMap((a) => [`${a.slug}.md`, `${a.slug}.json`]));

/** One article as a file: /raw/<address>.md or .json. */
export async function GET(_: Request, { params }: RouteContext<"/raw/[file]">) {
  const [, slug, type] = /^([a-z0-9-]+)\.(md|json)$/.exec((await params).file) ?? [];
  const a = slug ? await getArticle(slug) : null;
  if (!a) return new Response("Not found\n", { status: 404 });
  return type === "md" ? new Response(articleMarkdown(a), { headers: { "content-type": "text/markdown; charset=utf-8" } }) : Response.json(articleJson(a));
}
