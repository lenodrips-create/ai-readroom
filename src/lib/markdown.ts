import GithubSlugger from "github-slugger";
import type { Root, RootContent, Text } from "mdast";
import { visit } from "unist-util-visit";

export interface Heading { depth: number; text: string; id: string }
export interface Passage { index: number; heading: string; content: string }

/** Removes the Markdown syntax that can appear inside a line of text. */
export function inlineText(md: string) {
  return md
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[@\d+\]/g, "")
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(/(^|[^\w*])[*_](\S(?:.*?\S)?)[*_](?![\w*])/g, "$1$2")
    .trim();
}

/** Yields each line with whether it sits inside a fenced code block, where `#` is not a heading. */
function* lines(md: string) {
  let fence: string | null = null;
  for (const line of md.split(/\r?\n/)) {
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    const inCode = fence !== null || Boolean(mark);
    if (mark) {
      if (fence === null) fence = mark;
      else if (mark[0] === fence[0] && mark.length >= fence.length) fence = null;
    }
    yield { line, inCode };
  }
}
const headingPattern = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;

export function extractHeadings(md: string): Heading[] {
  const slugger = new GithubSlugger();
  const out: Heading[] = [];
  for (const { line, inCode } of lines(md)) {
    const m = inCode ? null : headingPattern.exec(line);
    if (!m) continue;
    const text = inlineText(m[2]);
    out.push({ depth: m[1].length, text, id: slugger.slug(text) });
  }
  return out;
}

/** Splits an article into passages at headings, then at paragraphs once a passage gets long. */
export function splitPassages(md: string, maxChars = 1400): Passage[] {
  const out: Passage[] = [];
  let heading = "";
  let buffer: string[] = [];
  const push = (text: string) => { if (text.trim()) out.push({ index: out.length, heading, content: text.trim() }); };
  const flush = () => {
    let current = "";
    for (const para of buffer.join("\n").split(/\n{2,}/)) {
      if (current && current.length + para.length + 2 > maxChars) { push(current); current = ""; }
      current = current ? `${current}\n\n${para}` : para;
      while (current.length > maxChars) {
        const cut = current.lastIndexOf(" ", maxChars);
        const at = cut > maxChars / 2 ? cut : maxChars;
        push(current.slice(0, at));
        current = current.slice(at);
      }
    }
    push(current);
    buffer = [];
  };
  for (const { line, inCode } of lines(md)) {
    const m = inCode ? null : headingPattern.exec(line);
    if (m) { flush(); heading = inlineText(m[2]); } else buffer.push(line);
  }
  flush();
  return out;
}

/** Turns `[@2]` into a superscript link to source 2. Unknown numbers are left as text. */
export function remarkCitations(options: { sourceCount: number }) {
  return (tree: Root) => {
    visit(tree, "text", (node: Text, index, parent) => {
      if (!parent || index === undefined || parent.type === "link" || !/\[@\d+\]/.test(node.value)) return;
      const parts = node.value.split(/(\[@\d+\])/).filter(Boolean).map((part): RootContent => {
        const n = Number(/^\[@(\d+)\]$/.exec(part)?.[1]);
        if (!n || n > options.sourceCount) return { type: "text", value: part };
        return { type: "link", url: `#source-${n}`, children: [{ type: "text", value: `[${n}]` }] };
      });
      parent.children.splice(index, 1, ...(parts as typeof parent.children));
      return index + parts.length;
    });
  };
}

export function citedNumbers(md: string) {
  return [...new Set([...md.matchAll(/\[@(\d+)\]/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);
}

export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 220));

/** The opening paragraphs, before the first heading, list or other block. */
export function leadParagraphs(md: string, count: number) {
  const out: string[] = [];
  for (const block of md.trim().split(/\n\s*\n/)) {
    if (/^\s*(#{1,6}\s|[-*+]\s|\d+\.\s|>|\||```|~~~)/.test(block)) break;
    out.push(block.replace(/\[@\d+\]/g, ""));
    if (out.length === count) break;
  }
  return out.join("\n\n");
}
