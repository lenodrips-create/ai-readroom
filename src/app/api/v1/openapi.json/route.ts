import { absoluteUrl, site } from "@/lib/site";
import { verificationStatuses } from "@/lib/types";
import { searchModes } from "@/lib/validation";
import { preflight, sendJson } from "@/server/http";

const query = (name: string, schema: object, description?: string, required = false) => ({ name, in: "query", required, description, schema });
const slug = { name: "slug", in: "path", required: true, schema: { type: "string" } };
const paging = (max: number, def: number) => [query("limit", { type: "integer", minimum: 1, maximum: max, default: def }), query("offset", { type: "integer", minimum: 0, default: 0 })];
const ref = (n: string) => ({ $ref: `#/components/schemas/${n}` });
const ok = (schema: object) => ({ description: "Success", content: { "application/json": { schema } } });
const err = (description: string) => ({ description, content: { "application/json": { schema: ref("Error") } } });
const list = (n: string) => ({ type: "object", properties: { data: { type: "array", items: ref(n) }, pagination: ref("Pagination") } });
const str = { type: "string" }; const int = { type: "integer" }; const date = { type: ["string", "null"], format: "date-time" };

const spec = {
  openapi: "3.1.0",
  info: { title: `${site.name} API`, version: "1.0.0", description: "Read-only access to published articles. No key is needed.", license: { name: site.license.short, url: site.license.url } },
  servers: [{ url: absoluteUrl("/api/v1") }],
  paths: {
    "/articles": { get: { operationId: "listArticles", summary: "List articles", parameters: [query("category", str, "Category slug"), query("tag", str, "Tag slug"), query("verification", { type: "string", enum: verificationStatuses }), query("updated_since", str, "ISO 8601 date or date-time"), query("sort", { type: "string", enum: ["updated", "title"], default: "updated" }), ...paging(100, 20)], responses: { 200: ok(list("ArticleSummary")), 400: err("Invalid parameter"), 429: err("Too many requests") } } },
    "/articles/{slug}": { get: { operationId: "getArticle", summary: "Read an article", parameters: [slug], responses: { 200: ok({ type: "object", properties: { data: ref("Article") } }), 404: err("Not found") } } },
    "/articles/{slug}/revisions": { get: { operationId: "listRevisions", summary: "List an article's revisions", parameters: [slug, ...paging(100, 20)], responses: { 200: ok({ type: "object" }), 404: err("Not found") } } },
    "/search": { get: { operationId: "searchArticles", summary: "Search articles", parameters: [query("q", { type: "string", maxLength: 300 }, undefined, true), query("mode", { type: "string", enum: searchModes, default: "hybrid" }, "Hybrid falls back to keyword when embeddings are unavailable. The response's mode says what ran."), query("category", str), ...paging(50, 10)], responses: { 200: ok({ type: "object", properties: { query: str, mode: { type: "string", enum: searchModes }, data: { type: "array", items: { allOf: [ref("ArticleSummary"), { type: "object", properties: { score: { type: "number" }, excerpt: str } }] } }, pagination: ref("Pagination") } }), 400: err("Invalid parameter"), 503: err("Semantic search unavailable") } } },
    "/categories": { get: { operationId: "listCategories", summary: "List categories", responses: { 200: ok({ type: "object" }) } } },
    "/tags": { get: { operationId: "listTags", summary: "List tags", responses: { 200: ok({ type: "object" }) } } },
  },
  components: { schemas: {
    ArticleSummary: { type: "object", properties: { id: { type: "string", format: "uuid" }, slug: str, title: str, summary: str, category: { type: ["string", "null"] }, tags: { type: "array", items: str },
      verification: { type: "object", properties: { status: { type: "string", enum: verificationStatuses }, verified_at: date } }, rating: { type: "object", properties: { average: { type: ["number", "null"] }, count: int } },
      source_count: int, word_count: int, revision: int, published_at: date, updated_at: date, license: str, links: { type: "object", properties: { html: str, markdown: str, json: str, permalink: str } } } },
    Article: { allOf: [ref("ArticleSummary"), { type: "object", properties: { content: { type: "string", description: "Markdown. [@2] refers to source number 2." }, sources: { type: "array", items: ref("Source") }, citation: str, related: { type: "array", items: { type: "object" } } } }] },
    Source: { type: "object", required: ["number", "title"], properties: { number: int, title: str, url: str, authors: str, publisher: str, published: str, doi: str } },
    Pagination: { type: "object", properties: { total: int, limit: int, offset: int, next_offset: { type: ["integer", "null"] } } },
    Error: { type: "object", properties: { error: { type: "object", properties: { code: str, message: str } } } },
  } },
};
export const OPTIONS = preflight;
export const GET = (req: Request) => sendJson(req, spec);
