import "server-only";
import { createHash } from "node:crypto";
import type { z } from "zod";
import { withinLimit } from "./rate-limit";

export const cors = {
  "access-control-allow-origin": "*", "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "content-type, if-none-match", "access-control-expose-headers": "etag, link, retry-after",
};
export const publicCache = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";
export const preflight = () => new Response(null, { status: 204, headers: { ...cors, "access-control-max-age": "86400" } });

export function problem(status: number, code: string, message: string, extra: HeadersInit = {}) {
  return Response.json({ error: { code, message } }, { status, headers: { ...cors, "cache-control": "no-store", ...extra } });
}
/** Sends a cacheable body with an ETag, answering 304 when the caller already has it. */
export function send(req: Request, body: string, type: string, headers: Record<string, string> = {}) {
  const etag = `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`;
  const h = { ...cors, "cache-control": publicCache, etag, "x-content-type-options": "nosniff", ...headers };
  if (req.headers.get("if-none-match")?.split(",").some((t) => t.trim().replace(/^W\//, "") === etag)) return new Response(null, { status: 304, headers: h });
  return new Response(body, { headers: { ...h, "content-type": type } });
}
export const sendJson = (req: Request, data: unknown, headers?: Record<string, string>) => send(req, JSON.stringify(data, null, 2), "application/json; charset=utf-8", headers);

export function parseQuery<T extends z.ZodType>(req: Request, schema: T): { data: z.infer<T>; error?: never } | { error: Response; data?: never } {
  const p = schema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (p.success) return { data: p.data };
  const i = p.error.issues[0];
  return { error: problem(400, "invalid_request", `${i.path.join(".")}: ${i.message}`) };
}
/** Wraps a public endpoint with a per-visitor limit and a safe response for unexpected failures. */
export async function endpoint(req: Request, fn: () => Promise<Response>, limit = 120, bucket = "api") {
  try {
    if (!(await withinLimit(bucket, req.headers, limit, 60))) return problem(429, "rate_limited", `Limit is ${limit} requests a minute. Download the datasets for bulk access.`, { "retry-after": "60" });
    return await fn();
  } catch (e) {
    console.error("[readroom] api error", e);
    return problem(500, "internal_error", "The request could not be completed.");
  }
}
