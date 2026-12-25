import { parse } from "yaml";
import type { Source } from "./types";

export interface ParsedArticle { title: string; summary: string; category: string; tags: string[]; sources: Source[]; content: string }
const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Reads an article file: optional YAML front matter, then Markdown. Throws an Error with a readable message. */
export function parseArticleFile(text: string): ParsedArticle {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text);
  let data: Record<string, unknown> = {};
  if (m) {
    let parsed: unknown;
    try { parsed = parse(m[1], { maxAliasCount: 0 }); } catch { throw new Error("The front matter is not valid YAML."); }
    if (parsed && (typeof parsed !== "object" || Array.isArray(parsed))) throw new Error("The front matter must be a list of names and values.");
    data = (parsed ?? {}) as Record<string, unknown>;
  }
  let content = (m ? m[2] : text.replace(/^\uFEFF/, "")).trim();
  let title = str(data.title);
  const first = /^#[ \t]+(.+?)[ \t]*(?:\r?\n|$)/.exec(content);
  // The page shows the title itself, so a matching first heading would repeat it.
  if (first && (!title || first[1] === title)) { title ||= first[1]; content = content.slice(first[0].length).trim(); }
  const sources = list(data.sources).map((s): Source => {
    if (typeof s === "string") return /^https?:\/\//.test(s) ? { title: s, url: s } : { title: s };
    const o = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    return Object.fromEntries(["title", "url", "authors", "publisher", "published", "doi"].map((k) => [k, str(o[k])]).filter(([k, v]) => v || k === "title")) as unknown as Source;
  });
  return { title, summary: str(data.summary), category: str(data.category), tags: list(data.tags).map(str).filter(Boolean), sources, content };
}
