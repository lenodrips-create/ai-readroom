import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate, plural, timeAgo } from "@/lib/format";
import { articlePath } from "@/lib/site";
import { type ArticleCard, type Verification, verificationLabels, verificationMeaning } from "@/lib/types";

export function PageTitle({ children, intro, eyebrow }: { children: ReactNode; intro?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="mb-7 border-b border-line pb-5">
      {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
      <h1 className="text-[1.8rem] sm:text-[2.2rem]">{children}</h1>
      {intro && <p className="mt-2.5 max-w-[65ch] font-read text-[1.125rem] text-body">{intro}</p>}
    </header>
  );
}
export const Ago = ({ date, prefix = "" }: { date: Date; prefix?: string }) => <time dateTime={date.toISOString()} title={date.toUTCString()}>{prefix}{timeAgo(date)}</time>;
export const Day = ({ date }: { date: Date }) => <time dateTime={date.toISOString()}>{formatDate(date)}</time>;

const tone: Record<Verification, string> = { verified: "text-good", needs_review: "text-warn", disputed: "text-bad", unverified: "text-muted" };
export const VerificationLabel = ({ status }: { status: Verification }) => <span className={`font-medium ${tone[status]}`} title={verificationMeaning[status]}>{verificationLabels[status]}</span>;

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="border-y border-line py-8"><p className="font-read text-[1.125rem]">{children}</p>{action && <div className="mt-4">{action}</div>}</div>;
}
export const Dot = () => <span aria-hidden className="mx-2 text-muted">·</span>;

export function ArticleList({ items, excerpts }: { items: ArticleCard[]; excerpts?: Record<string, ReactNode> }) {
  return (
    <ul>
      {items.map((a) => (
        <li key={a.id} className="border-b border-hairline py-4 first:pt-0">
          <h2 className="text-[1.15rem]"><Link href={articlePath(a.slug)}>{a.title}</Link></h2>
          <p className="mt-1 font-read text-[1.0625rem]">{excerpts?.[a.id] ?? a.summary}</p>
          <p className="mt-1.5 text-[0.9rem] text-muted">
            <VerificationLabel status={a.verification} />
            {a.categorySlug && <><Dot /><Link href={`/categories/${a.categorySlug}`}>{a.categoryName}</Link></>}
            <Dot />{plural(a.sourceCount, "source")}<Dot /><Ago date={a.updatedAt} prefix="Updated " />
          </p>
        </li>
      ))}
    </ul>
  );
}
export function Pagination({ total, page, size, href }: { total: number; page: number; size: number; href: (page: number) => string }) {
  const pages = Math.ceil(total / size);
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
      {page > 1 ? <Link className="btn btn-quiet btn-small" href={href(page - 1)}>Previous</Link> : <span />}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn btn-quiet btn-small" href={href(page + 1)}>Next</Link> : <span />}
    </nav>
  );
}
export const pageNumber = (v: unknown) => Math.min(10_000, Math.max(1, Math.trunc(Number(v)) || 1));
export function Tabs({ items }: { items: { label: string; href: string; current: boolean }[] }) {
  return (
    <nav className="mb-6 flex gap-x-6 overflow-x-auto overflow-y-hidden border-b border-line whitespace-nowrap">
      {items.map((t) => <Link key={t.href} href={t.href} aria-current={t.current ? "page" : undefined}
        className={`-mb-px border-b-2 py-2.5 ${t.current ? "border-ink font-medium text-ink hover:no-underline" : "border-transparent"}`}>{t.label}</Link>)}
    </nav>
  );
}
