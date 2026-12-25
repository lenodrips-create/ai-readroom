import { diffArrays, diffWordsWithSpace } from "diff";

export type Part = { text: string; kind: "same" | "add" | "del" };
export type DiffRow = { kind: "same" | "add" | "del" | "change"; before?: Part[]; after?: Part[] };

/** Compares line by line, then marks the changed words where one line replaced another. */
export function diffLines(before: string, after: string): DiffRow[] {
  const rows: DiffRow[] = [];
  const chunks = diffArrays(before.split(/\r?\n/), after.split(/\r?\n/));
  const whole = (text: string, kind: Part["kind"]): Part[] => [{ text, kind }];
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    if (!c.added && !c.removed) { c.value.forEach((t) => rows.push({ kind: "same", before: whole(t, "same"), after: whole(t, "same") })); continue; }
    const next = chunks[i + 1];
    const paired = c.removed ? next?.added : next?.removed;
    const del = c.removed ? c.value : paired ? next.value : [];
    const add = c.added ? c.value : paired ? next.value : [];
    if (paired) i++;
    for (let k = 0; k < Math.max(del.length, add.length); k++) {
      const [d, a] = [del[k], add[k]];
      if (d !== undefined && a !== undefined) {
        const words = diffWordsWithSpace(d, a);
        rows.push({ kind: "change", before: words.filter((w) => !w.added).map((w) => ({ text: w.value, kind: w.removed ? "del" : "same" })), after: words.filter((w) => !w.removed).map((w) => ({ text: w.value, kind: w.added ? "add" : "same" })) });
      } else if (d !== undefined) rows.push({ kind: "del", before: whole(d, "del") });
      else rows.push({ kind: "add", after: whole(a, "add") });
    }
  }
  return rows;
}
/** Hides long unchanged stretches, keeping a few lines around each change. */
export function collapse(rows: DiffRow[], context = 2): (DiffRow | { kind: "skip"; count: number })[] {
  const keep = new Set<number>();
  rows.forEach((r, i) => { if (r.kind !== "same") for (let k = i - context; k <= i + context; k++) keep.add(k); });
  const out: (DiffRow | { kind: "skip"; count: number })[] = [];
  let skipped = 0;
  rows.forEach((r, i) => {
    if (keep.has(i)) { if (skipped) out.push({ kind: "skip", count: skipped }); skipped = 0; out.push(r); } else skipped++;
  });
  if (skipped) out.push({ kind: "skip", count: skipped });
  return out;
}
