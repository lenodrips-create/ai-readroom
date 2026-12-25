import Link from "next/link";
import { ActionForm, Submit } from "@/components/action-form";
import { Day, Empty, pageNumber, Pagination } from "@/components/ui";
import { roleLabels, roles } from "@/lib/types";
import { listProfiles } from "@/server/articles";
import { setUserAccess } from "@/server/actions/moderation";
import { requireAdmin } from "@/server/viewer";

const size = 50;
export default async function Members({ searchParams }: PageProps<"/admin/members">) {
  const viewer = await requireAdmin("/admin/members");
  const p = await searchParams;
  const q = typeof p.q === "string" ? p.q.slice(0, 80) : "";
  const page = pageNumber(p.page);
  const { items, total } = await listProfiles({ q, limit: size, offset: (page - 1) * size });
  return <>
    <dl className="mb-6 grid gap-x-8 gap-y-1 text-[0.95rem] sm:grid-cols-[auto_1fr] [&_dt]:font-semibold"><dt>Contributor</dt><dd>Submissions wait for review.</dd><dt>Editor</dt><dd>Publishes directly.</dd><dt>Moderator</dt><dd>Also reviews submissions and reports, verifies, features and archives.</dd><dt>Administrator</dt><dd>Also manages members and subjects.</dd></dl>
    <form className="mb-5 flex gap-3"><input className="field max-w-80" name="q" type="search" defaultValue={q} placeholder="Name or username" aria-label="Name or username" /><button className="btn btn-quiet">Find</button></form>
    {items.length ? <ul>{items.map((m) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline py-4">
      <div><Link href={`/contributors/${m.username}`} className="font-semibold">{m.displayName}</Link> <span className="text-muted">@{m.username}</span><p className="text-[0.9rem] text-muted">Joined <Day date={m.createdAt} />, {m.edits} published{m.suspendedAt && <strong className="text-bad">, suspended</strong>}</p></div>
      {m.id === viewer.id ? <span className="text-muted">You ({roleLabels[m.role]})</span> : <ActionForm key={`${m.role}${m.suspendedAt}`} action={setUserAccess} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="userId" value={m.id} /><select name="role" aria-label={`Role for ${m.username}`} defaultValue={m.role} className="field w-44">{roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</select>
        <label className="flex items-center gap-2"><input type="checkbox" name="suspended" value="true" defaultChecked={Boolean(m.suspendedAt)} className="size-5" />Suspended</label><Submit className="btn btn-quiet btn-small">Save</Submit></ActionForm>}
    </li>)}</ul> : <Empty>No members match.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/admin/members?q=${encodeURIComponent(q)}&page=${n}`} />
  </>;
}
