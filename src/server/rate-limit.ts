import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { asSystem } from "./db";
import { AppError } from "./errors";

/** IP addresses are hashed with a secret, so the table never holds a raw address. */
function visitorKey(h: Headers) {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("RATE_LIMIT_SECRET is not set.");
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return createHmac("sha256", secret ?? "development-only").update(ip).digest("base64url").slice(0, 24);
}
export async function withinLimit(bucket: string, who: string | Headers, limit: number, seconds: number) {
  const key = `${bucket}:${typeof who === "string" ? who : visitorKey(who)}`;
  return asSystem(async (tx) => (await tx<{ ok: boolean }[]>`select public.hit_rate_limit(${key}, ${limit}, ${seconds}) as ok`)[0].ok);
}
export async function enforceLimit(bucket: string, userId: string | null, limit: number, seconds: number) {
  if (!(await withinLimit(bucket, userId ?? (await headers()), limit, seconds))) throw new AppError("rate_limited");
}
