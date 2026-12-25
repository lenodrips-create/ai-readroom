import { allCards, getArticle } from "@/data/articles";
import { configured } from "@/data/client";
import { datasets } from "@/data/datasets";

export const dynamic = "force-static";
export const generateStaticParams = () => Object.keys(datasets).map((file) => ({ file }));

export async function GET(_: Request, { params }: RouteContext<"/datasets/[file]">) {
  const d = datasets[(await params).file];
  if (!d) return new Response("Not found\n", { status: 404 });
  const lines = d.header ? [d.header] : [];
  const slugs = configured ? (await allCards()).map((a) => a.slug).sort() : [];
  for (let i = 0; i < slugs.length; i += 10) {
    for (const a of await Promise.all(slugs.slice(i, i + 10).map(getArticle))) if (a) lines.push(...d.rows(a));
  }
  return new Response(lines.map((l) => `${l}\n`).join(""), { headers: { "content-type": d.type } });
}
