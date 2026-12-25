import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArticleBody } from "@/components/article-body";
import { collapse, diffLines } from "@/lib/diff";
import { articleMarkdown, csvCell, jsonForScript } from "@/lib/export";
import { timeAgo } from "@/lib/format";
import { parseArticleFile } from "@/lib/frontmatter";
import { extractHeadings, leadParagraphs, splitPassages } from "@/lib/markdown";
import { fuseRanks } from "@/lib/rank";
import type { Article } from "@/lib/types";
import { articleSchema, reportSchema, safeNext, slugify, sourceSchema } from "@/lib/validation";

const render = (md: string, sourceCount = 0) => renderToStaticMarkup(<ArticleBody content={md} sourceCount={sourceCount} />);

describe("article rendering", () => {
  it("never outputs unsafe HTML or links", () => {
    const html = render('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[a](javascript:alert(1)) [b](data:text/html,x) [c](//evil.example)');
    expect(html).not.toMatch(/<script|<img|javascript:|data:text|<[^>]+onerror/);
    expect(html).toContain('rel="nofollow ugc noopener"');
  });
  it("shows images only from allowed hosts", () => {
    expect(render("![x](https://upload.wikimedia.org/a.png)")).toContain("<img");
    expect(render("![x](https://evil.example/upload.wikimedia.org/a.png)")).not.toContain("<img");
  });
  it("links citations only to sources that exist", () => {
    const html = render("Fact.[@1] Other.[@9] `[@1]`", 1);
    expect(html).toContain('href="#source-1"');
    expect(html).toContain("[@9]");
    expect(html).toContain("<code>[@1]</code>");
  });
  it("gives headings the ids that the contents list uses", () => {
    const md = "## One *two*\n\n```\n## not a heading\n```\n\n## One two\n\n### `code` & more";
    const ids = extractHeadings(md).map((h) => h.id);
    expect(ids).toHaveLength(3);
    for (const id of ids) expect(render(md)).toContain(`id="${id}"`);
  });
});

describe("text processing", () => {
  it("splits passages without losing words", () => {
    const md = `Intro.\n\n## A\n\n${"word ".repeat(900)}\n\n## B\n\nEnd.`;
    const p = splitPassages(md, 1000);
    expect(p.every((x) => x.content.length <= 1000)).toBe(true);
    expect(p.map((x) => x.content).join(" ").match(/word/g)).toHaveLength(900);
    expect([p[0].heading, p.at(-1)?.heading]).toEqual(["", "B"]);
  });
  it("takes only opening paragraphs as the lead", () => expect(leadParagraphs("One.[@1]\n\nTwo.\n\nThree.", 2)).toBe("One.\n\nTwo."));
  it("marks changed words and hides unchanged lines", () => {
    const rows = diffLines(["a", "b", "c", "d", "the old text"].join("\n"), ["a", "b", "c", "d", "the new text", "added"].join("\n"));
    expect(rows.map((r) => r.kind)).toEqual(["same", "same", "same", "same", "change", "add"]);
    expect(rows[4].after?.find((p) => p.kind === "add")?.text).toBe("new");
    expect(collapse(rows)[0]).toEqual({ kind: "skip", count: 2 });
  });
  it("ranks results found by both searches first", () => {
    const x = (id: string) => ({ id, score: 1 });
    expect(fuseRanks([x("a"), x("b")], [x("b"), x("c")]).map((r) => r.id)[0]).toBe("b");
  });
  it("describes elapsed time", () => {
    const now = Date.now();
    expect([timeAgo(new Date(now - 30_000), now), timeAgo(new Date(now - 7_200_000), now)]).toEqual(["just now", "2 hours ago"]);
  });
});

describe("imported files", () => {
  it("reads front matter and drops a repeated title", () => {
    const a = parseArticleFile("---\ntitle: Tea\ncategory: science\ntags: [a, b]\nsources:\n  - title: T\n    published: 1998\n  - https://example.org\n---\n# Tea\n\nBody");
    expect(a).toMatchObject({ title: "Tea", tags: ["a", "b"], content: "Body", sources: [{ title: "T", published: "1998" }, { url: "https://example.org" }] });
  });
  it("rejects bad YAML and alias bombs", () => {
    expect(() => parseArticleFile("---\na: [\n---\n")).toThrow(/YAML/);
    expect(() => parseArticleFile("---\na: &x [1,2]\nb: *x\n---\n")).toThrow(/YAML/);
  });
});

describe("validation", () => {
  it("keeps sign-in redirects on this site", () => {
    for (const bad of ["//evil.example", "https://evil.example", "/\\evil.example", "/a\nb", undefined]) expect(safeNext(bad)).toBe("/");
    expect(safeNext("/wiki/a?b=1")).toBe("/wiki/a?b=1");
  });
  it("cleans addresses, tags and sources", () => {
    expect(slugify("Café & Schrödinger's cat!")).toBe("cafe-schrodingers-cat");
    expect(sourceSchema.safeParse({ title: "x", url: "javascript:alert(1)" }).success).toBe(false);
    expect(sourceSchema.parse({ title: "x", url: "", doi: "" })).toEqual({ title: "x" });
    const a = articleSchema.parse({ title: "Tea", summary: "", content: "", categoryId: "1", tags: "Green Tea, green tea,", sources: "[]", editSummary: "" });
    expect(a.tags).toEqual(["green-tea"]);
    expect(reportSchema.safeParse({ reason: "nope", quote: "", details: "long enough text", evidenceUrl: "" }).success).toBe(false);
  });
});

describe("exports", () => {
  it("defuses spreadsheet formulas and script endings", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(jsonForScript({ a: "</script>" })).not.toContain("</script>");
  });
  it("writes numbered references", () => {
    const now = new Date();
    const md = articleMarkdown({ slug: "tea", title: 'Tea: "the" drink', summary: "S", content: "Fact.[@1]", verification: "unverified", tags: [], sources: [{ title: "Book", url: "https://example.org" }], revisionNumber: 1, updatedAt: now, publishedAt: now, verifiedAt: null } as unknown as Article);
    expect(md).toContain('title: "Tea: \\"the\\" drink"');
    expect(md).toContain("Fact.[1]");
    expect(md).toContain("1. [Book](<https://example.org>).");
  });
});
