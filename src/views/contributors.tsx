import Link from "next/link";
import { Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { plural } from "@/lib/format";
import { roleLabels } from "@/lib/types";
import { listProfiles } from "@/data/articles";
import type { ViewProps } from "./view";

const size = 50;
export default async function Contributors({ search: p }: ViewProps) {
  const page = pageNumber(p.page);
  const { items, total } = await listProfiles({ activeOnly: true, limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle intro="People whose edits have been published.">Contributors</PageTitle>
    {items.length ? <ul>{items.map((m) => <li key={m.id} className="flex items-baseline justify-between gap-6 border-b border-hairline py-3"><span><Link href={`/contributors/${m.username}`} className="font-read text-[1.125rem] font-semibold">{m.displayName}</Link> <span className="text-muted">{roleLabels[m.role]}</span></span><span className="text-muted">{plural(m.edits, "published edit")}</span></li>)}</ul>
      : <Empty action={<Link className="btn" href="/new">New article</Link>}>No one has published an edit yet. The starter articles came with the site.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/contributors?page=${n}`} />
  </>;
}
