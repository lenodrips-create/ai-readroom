"use client";
import { startTransition, useActionState, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { citedNumbers } from "@/lib/markdown";
import type { Source } from "@/lib/types";
import { saveArticle } from "@/server/actions/articles";
import { ArticleBody } from "./article-body";
import { SourceList } from "./sources";

export interface EditorValues { title: string; summary: string; content: string; categoryId: string; tags: string; sources: Source[] }
interface Props {
  categories: { id: number; slug: string; name: string }[]; initial: EditorValues;
  articleId?: string; baseRevisionId?: number; canPublish: boolean; canDraft: boolean; startWithImport?: boolean;
}
const tools: { label: string; title: string; before: string; after?: string; line?: boolean; sample: string }[] = [
  { label: "B", title: "Bold", before: "**", after: "**", sample: "bold text" }, { label: "I", title: "Italic", before: "*", after: "*", sample: "italic text" },
  { label: "Heading", title: "Heading", before: "## ", line: true, sample: "Heading" }, { label: "Link", title: "Link", before: "[", after: "](https://)", sample: "link text" },
  { label: "List", title: "Bulleted list", before: "- ", line: true, sample: "List item" }, { label: "Quote", title: "Quotation", before: "> ", line: true, sample: "Quotation" },
];
const sourceFields: [keyof Source, string, string][] = [["title", "Title", "sm:col-span-2"], ["authors", "Authors", ""], ["publisher", "Publisher or journal", ""], ["url", "Web address", ""], ["doi", "DOI", ""], ["published", "Year or date", ""]];

export function Editor({ categories, initial, articleId, baseRevisionId, canPublish, canDraft, startWithImport = false }: Props) {
  const [v, setV] = useState(initial);
  const [editSummary, setEditSummary] = useState("");
  const [view, setView] = useState<"write" | "preview">("write");
  const [importing, setImporting] = useState(startWithImport);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [state, dispatch, pending] = useActionState(saveArticle, null);
  const area = useRef<HTMLTextAreaElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const submitted = useRef(false);
  const preview = useDeferredValue(v.content);
  const body = useMemo(() => <ArticleBody content={preview} sourceCount={v.sources.length} />, [preview, v.sources.length]);
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  const set = <K extends keyof EditorValues>(k: K, value: EditorValues[K]) => setV((old) => ({ ...old, [k]: value }));
  const errors = state?.errors ?? {};
  const missing = citedNumbers(v.content).filter((n) => n < 1 || n > v.sources.length);

  useEffect(() => { if (state) { submitted.current = false; status.current?.focus(); } }, [state]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { if (!submitted.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function insert(before: string, after = "", sample = "", line = false) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const text = value.slice(s, e) || sample;
    const lead = line && s > 0 && value[s - 1] !== "\n" ? "\n\n" : "";
    const out = line ? text.split("\n").map((l) => before + l).join("\n") : before + text + after;
    el.focus();
    set("content", value.slice(0, s) + lead + out + value.slice(e));
    const from = s + lead.length + before.length;
    requestAnimationFrame(() => el.setSelectionRange(from, from + text.length));
  }
  async function runImport() {
    try {
      const { parseArticleFile } = await import("@/lib/frontmatter");
      const p = parseArticleFile(importText);
      const category = categories.find((c) => c.slug === p.category.toLowerCase() || c.name.toLowerCase() === p.category.toLowerCase());
      setV((old) => ({ title: p.title || old.title, summary: p.summary || old.summary, content: p.content, categoryId: category ? String(category.id) : old.categoryId, tags: p.tags.join(", ") || old.tags, sources: p.sources.length ? p.sources : old.sources }));
      setImporting(false); setImportError("");
    } catch (e) { setImportError(e instanceof Error ? e.message : "That file could not be read."); }
  }
  const setSource = (i: number, k: keyof Source, value: string) => set("sources", v.sources.map((s, j) => (j === i ? { ...s, [k]: value } : s)));
  const note = (k: string, hint?: string) => (errors[k] || hint) && <p id={`e-${k}`} className={`mt-1.5 text-[0.9rem] ${errors[k] ? "text-bad" : "text-muted"}`}>{errors[k] ?? hint}</p>;
  const attrs = (k: string) => ({ id: k, name: k, "aria-invalid": errors[k] ? true : undefined, "aria-describedby": `e-${k}` });

  if (importing) return (
    <section aria-labelledby="import-title" className="space-y-4">
      <h2 id="import-title" className="text-[1.35rem]">Start from a Markdown file</h2>
      <p className="max-w-[65ch] font-read text-[1.0625rem]">Paste an article, or choose a <code>.md</code> file. Front matter fills in the title, summary, subject, tags and sources. You can check everything before you submit.</p>
      <input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" aria-label="Markdown file" className="block w-full file:mr-4 file:rounded-[3px] file:border file:border-solid file:border-[#8c9095] file:bg-white file:px-4 file:py-2"
        onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 400_000) return setImportError("That file is larger than 400 KB."); setImportError(""); setImportText(await f.text()); }} />
      <textarea className="field font-mono text-[0.95rem]" rows={16} aria-label="Markdown" value={importText} onChange={(e) => setImportText(e.target.value)}
        placeholder={"---\ntitle: Your title\nsummary: One or two sentences\ncategory: science\ntags: [one, two]\nsources:\n  - title: Source title\n    url: https://example.org\n---\n\nYour article"} />
      {importError && <p role="alert" className="text-bad">{importError}</p>}
      <div className="flex flex-wrap gap-3"><button type="button" className="btn" disabled={!importText.trim()} onClick={runImport}>Continue to editor</button><button type="button" className="btn btn-quiet" onClick={() => setImporting(false)}>Write in the editor instead</button></div>
    </section>
  );

  return (
    <form className="space-y-6" action={dispatch} onSubmit={(e) => {
      e.preventDefault(); submitted.current = true;
      const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => dispatch(data));
    }}>
      {state?.message && <p ref={status} tabIndex={-1} role="alert" className="border-l-3 border-bad bg-[#fbf0f0] px-4 py-2.5 text-bad">{state.message}</p>}
      {articleId && <input type="hidden" name="articleId" value={articleId} />}
      {baseRevisionId && <input type="hidden" name="baseRevisionId" value={baseRevisionId} />}
      <input type="hidden" name="sources" value={JSON.stringify(v.sources)} />
      <div>
        <div className="flex items-baseline justify-between gap-4"><label className="label" htmlFor="title">Title</label>
          {!articleId && <button type="button" className="text-link hover:underline" onClick={() => setImporting(true)}>Import Markdown</button>}</div>
        <input {...attrs("title")} className="field font-heading text-[1.25rem] font-bold" required maxLength={160} value={v.title} onChange={(e) => set("title", e.target.value)} />{note("title")}
      </div>
      <div><label className="label" htmlFor="summary">Summary</label>
        <textarea {...attrs("summary")} className="field" rows={3} maxLength={500} value={v.summary} onChange={(e) => set("summary", e.target.value)} />
        {note("summary", `One or two plain sentences that define the topic. ${v.summary.length} of 500 characters.`)}</div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div><label className="label" htmlFor="categoryId">Subject</label>
          <select {...attrs("categoryId")} className="field" required value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)}><option value="">Choose a subject</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{note("categoryId")}</div>
        <div><label className="label" htmlFor="tags">Tags</label><input {...attrs("tags")} className="field" value={v.tags} onChange={(e) => set("tags", e.target.value)} />{note("tags", "Separate with commas. Up to 12.")}</div>
      </div>
      <div>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line pb-2">
          <label className="label mb-0" htmlFor="content">Article</label>
          <div role="toolbar" aria-label="Formatting" className={`flex flex-wrap gap-1 ${view === "preview" ? "max-xl:hidden" : ""}`}>
            {tools.map((t) => <button key={t.title} type="button" title={t.title} aria-label={t.title} className={`h-9 min-w-9 px-2.5 text-ink hover:bg-wash ${t.label === "B" ? "font-bold" : t.label === "I" ? "font-read italic" : ""}`} onClick={() => insert(t.before, t.after, t.sample, t.line)}>{t.label}</button>)}
            <button type="button" className="h-9 px-2.5 text-ink hover:bg-wash disabled:hover:bg-transparent" disabled={!v.sources.length} title={v.sources.length ? "Cite the last source" : "Add a source below first"} onClick={() => insert(`[@${v.sources.length}]`)}>Cite</button>
          </div>
          <div className="flex xl:hidden">{(["write", "preview"] as const).map((k) => <button key={k} type="button" aria-pressed={view === k} className={`h-9 border border-[#8c9095] px-3 capitalize not-first:-ml-px ${view === k ? "bg-ink text-white" : ""}`} onClick={() => setView(k)}>{k}</button>)}</div>
        </div>
        <div className="grid xl:grid-cols-2">
          <textarea ref={area} {...attrs("content")} spellCheck className={`field min-h-[34rem] resize-y rounded-none border-t-0 font-mono text-[0.95rem] leading-[1.6] ${view === "preview" ? "max-xl:hidden" : ""}`} value={v.content} onChange={(e) => set("content", e.target.value)} />
          <section aria-label="Preview" className={`max-h-[60rem] min-h-[34rem] overflow-y-auto border border-t-0 border-line p-5 xl:border-l-0 ${view === "write" ? "max-xl:hidden" : ""}`}>{preview.trim() ? body : <p className="text-muted">The preview appears here as you write.</p>}</section>
        </div>
        {note("content", "Use ## for section headings. Write [@1] to cite source 1.")}
        {missing.length > 0 && <p role="status" className="mt-1.5 text-[0.9rem] text-warn">The text cites {missing.map((n) => `[@${n}]`).join(", ")}, but there is no source with that number.</p>}
      </div>
      <fieldset>
        <legend className="mb-2 font-heading text-[1.3rem] font-bold text-ink">Sources</legend>
        {!v.sources.length && <p className="mb-3 text-muted">Add the sources that support this article. An article without sources can’t be verified.</p>}
        <ol className="space-y-4">
          {v.sources.map((s, i) => (
            <li key={i} className="border border-line p-4">
              <div className="mb-3 flex items-center justify-between"><span className="font-semibold text-ink">Source {i + 1}</span><button type="button" className="text-link hover:underline" aria-label={`Remove source ${i + 1}`} onClick={() => set("sources", v.sources.filter((_, j) => j !== i))}>Remove</button></div>
              <div className="grid gap-3 sm:grid-cols-2">{sourceFields.map(([k, label, cls]) => <label key={k} className={cls}><span className="mb-1 block text-[0.9rem]">{label}</span><input className="field" required={k === "title"} type={k === "url" ? "url" : "text"} value={s[k] ?? ""} onChange={(e) => setSource(i, k, e.target.value)} /></label>)}</div>
            </li>
          ))}
        </ol>
        {errors.sources && <p className="mt-2 text-bad">{errors.sources}</p>}
        <button type="button" className="btn btn-quiet mt-4" onClick={() => set("sources", [...v.sources, { title: "" }])}>Add source</button>
        {v.sources.some((s) => s.title) && <div className="mt-6 xl:hidden"><SourceList sources={v.sources} /></div>}
      </fieldset>
      <div><label className="label" htmlFor="editSummary">{articleId ? "What did you change?" : "Note for reviewers (optional)"}</label>
        <input {...attrs("editSummary")} className="field" maxLength={300} required={Boolean(articleId)} value={editSummary} onChange={(e) => setEditSummary(e.target.value)} />{note("editSummary", "Shown in the article’s public history.")}</div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <button className="btn" name="intent" value="publish" disabled={pending}>{canPublish ? "Publish" : "Submit for review"}</button>
        {canDraft && <button className="btn btn-quiet" name="intent" value="draft" disabled={pending}>Save draft</button>}
        {!canPublish && <p className="hint basis-full">A moderator reviews submissions before they are published. By submitting, you agree to license your text under CC BY-SA 4.0.</p>}
        {canPublish && <p className="hint basis-full">By publishing, you agree to license your text under CC BY-SA 4.0.</p>}
      </div>
    </form>
  );
}
