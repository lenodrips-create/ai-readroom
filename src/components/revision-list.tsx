import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { comparePath, revisionPath } from "@/lib/site";
import type { RevisionListItem } from "@/lib/types";
import { Ago, Dot } from "./ui";

export const Author = ({ r }: { r: Pick<RevisionListItem, "authorUsername" | "authorName" | "viaAgent" | "editSummary"> }) => <>
  {r.authorUsername ? <Link href={`/contributors/${r.authorUsername}`}>{r.authorName}</Link> : "AI Readroom"}{r.viaAgent && " using an AI agent"}</>;

export function RevisionList({ items }: { items: RevisionListItem[] }) {
  return (
    <ul>
      {items.map((r) => (
        <li key={r.id} className="border-b border-hairline py-3.5 first:pt-0">
          <p className="font-read text-[1.125rem]"><Link className="font-semibold" href={revisionPath(r.articleSlug, r.number)}>{r.articleTitle}</Link>
            {r.editSummary && <span>: {r.editSummary}</span>}</p>
          <p className="mt-0.5 text-[0.9rem] text-muted">Revision {r.number} by <Author r={r} /><Dot /><Ago date={r.createdAt} /><Dot />{formatNumber(r.size)} characters
            {r.number > 1 && <><Dot /><Link href={comparePath(r.articleSlug, r.number)}>See changes</Link></>}</p>
        </li>
      ))}
    </ul>
  );
}
