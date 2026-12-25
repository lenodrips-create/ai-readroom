import { collapse, diffLines, type Part } from "@/lib/diff";
import { formatSource } from "@/lib/export";
import { plural } from "@/lib/format";
import type { Revision } from "@/lib/types";

const Cell = ({ parts, side }: { parts?: Part[]; side: "del" | "add" }) => (
  <td className={`w-1/2 border border-hairline px-3 py-1.5 align-top whitespace-pre-wrap [overflow-wrap:anywhere] ${!parts ? "bg-wash" : parts.some((p) => p.kind !== "same") ? (side === "del" ? "bg-[#fcf3f3]" : "bg-[#f1f8f3]") : ""}`}>
    {parts?.map((p, i) => p.kind === "del" ? <del key={i} className="bg-[#f3caca] no-underline">{p.text}</del> : p.kind === "add" ? <ins key={i} className="bg-[#c5e6cf] no-underline">{p.text}</ins> : <span key={i}>{p.text}</span>)}
  </td>
);
export function DiffTable({ title, before, after }: { title: string; before: string; after: string }) {
  if (before === after) return null;
  return (
    <section className="mb-7">
      <h2 className="mb-2 text-[1.2rem]">{title}</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[40rem] table-fixed border-collapse text-[0.95rem]">
        <thead className="sr-only"><tr><th>Before</th><th>After</th></tr></thead>
        <tbody>{collapse(diffLines(before, after)).map((r, i) => r.kind === "skip"
          ? <tr key={i}><td colSpan={2} className="border border-hairline px-3 py-1 text-center text-[0.85rem] text-muted">{plural(r.count, "unchanged line")}</td></tr>
          : <tr key={i}><Cell parts={"before" in r ? r.before : undefined} side="del" /><Cell parts={"after" in r ? r.after : undefined} side="add" /></tr>)}</tbody>
      </table></div>
    </section>
  );
}
type Side = Pick<Revision, "title" | "summary" | "content" | "tags" | "sources" | "categoryId">;
const empty: Side = { title: "", summary: "", content: "", tags: [], sources: [], categoryId: null };
export function RevisionDiff({ from, to, categories }: { from: Side | null; to: Side; categories: { id: number; name: string }[] }) {
  const a = from ?? empty;
  const fields: [string, string, string][] = [
    ["Title", a.title, to.title], ["Summary", a.summary, to.summary], ["Article", a.content, to.content],
    ["Subject", categories.find((c) => c.id === a.categoryId)?.name ?? "", categories.find((c) => c.id === to.categoryId)?.name ?? ""],
    ["Tags", [...a.tags].sort().join("\n"), [...to.tags].sort().join("\n")], ["Sources", a.sources.map(formatSource).join("\n"), to.sources.map(formatSource).join("\n")],
  ];
  const changed = fields.filter(([, x, y]) => x !== y);
  return changed.length ? changed.map(([t, x, y]) => <DiffTable key={t} title={t} before={x} after={y} />) : <p className="notice">These versions are identical.</p>;
}
