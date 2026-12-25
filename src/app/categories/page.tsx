import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { plural } from "@/lib/format";
import { listCategories } from "@/server/articles";

export const metadata: Metadata = { title: "Subjects" };
export default async function Subjects() {
  return <>
    <PageTitle intro={<>Every article belongs to one subject. Tags connect articles across subjects: <Link href="/tags">see all tags</Link>.</>}>Subjects</PageTitle>
    <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
      {(await listCategories()).map((c) => <li key={c.id}>
        <h2 className="text-[1.2rem]"><Link href={`/categories/${c.slug}`}>{c.name}</Link></h2>
        <p className="mt-0.5 font-read text-[1.0625rem]">{c.description}</p><p className="text-[0.95rem] text-muted">{plural(c.articleCount, "article")}</p>
      </li>)}
    </ul>
  </>;
}
