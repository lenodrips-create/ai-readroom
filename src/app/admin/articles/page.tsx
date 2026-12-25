import Link from "next/link";
import { Ago, Empty, pageNumber, Pagination, VerificationLabel } from "@/components/ui";
import { articlePath } from "@/lib/site";
import { adminArticles } from "@/server/moderation";
import { requireAdmin } from "@/server/viewer";

const size = 50;
const statuses = ["published", "pending", "draft", "archived"];
export default async function AdminArticles({ searchParams }: PageProps<"/admin/articles">) {
  const viewer = await requireAdmin("/admin/articles");
  const p = await searchParams;
  const q = typeof p.q === "string" ? p.q.slice(0, 160) : "";
  const status = statuses.find((s) => s === p.status);
  const page = pageNumber(p.page);
  const { items, total } = await adminArticles(viewer.id, { q, status, limit: size, offset: (page - 1) * size });
  return <>
    <form className="mb-5 flex flex-wrap gap-3">
      <input className="field max-w-80" name="q" type="search" defaultValue={q} placeholder="Title" aria-label="Title" />
      <select className="field max-w-48" name="status" defaultValue={status ?? ""} aria-label="Status"><option value="">Any status</option>{statuses.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>
      <button className="btn btn-quiet">Filter</button>
    </form>
    {items.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>Title</th><th>Status</th><th>Verification</th><th>Sources</th><th>Flags</th><th>Updated</th></tr></thead>
      <tbody>{items.map((a) => <tr key={a.id}><td><Link href={articlePath(a.slug)}>{a.title}</Link></td><td className="capitalize">{a.status}</td><td><VerificationLabel status={a.verification} /></td><td>{a.status === "published" ? a.sourceCount : ""}</td><td>{[a.featuredAt && "Featured", a.isProtected && "Protected"].filter(Boolean).join(", ")}</td><td className="whitespace-nowrap"><Ago date={a.updatedAt} /></td></tr>)}</tbody></table></div> : <Empty>No articles match.</Empty>}
    <p className="hint mt-4">Open an article to feature, protect, verify or archive it.</p>
    <Pagination {...{ total, page, size }} href={(n) => `/admin/articles?${new URLSearchParams({ q, ...(status ? { status } : {}), page: String(n) })}`} />
  </>;
}
