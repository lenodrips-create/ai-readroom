import "server-only";
import { createHash } from "node:crypto";
import { asSystem, asUser } from "./db";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export interface ApiToken { id: number; name: string; createdAt: Date; lastUsedAt: Date | null }
export const listTokens = (userId: string) => asUser(userId, async (tx) => [...await tx<ApiToken[]>`
  select id, name, created_at as "createdAt", last_used_at as "lastUsedAt" from public.api_tokens order by id desc`]);

/** Returns the owner of a valid token, or null. Suspended owners are refused later, when they save. */
export async function tokenOwner(header: string | null) {
  const token = /^Bearer (rr_[\w-]{43})$/.exec(header ?? "")?.[1];
  if (!token) return null;
  const [row] = await asSystem((tx) => tx<{ userId: string }[]>`update public.api_tokens set last_used_at = now() where token_hash = ${hashToken(token)} returning user_id as "userId"`);
  return row?.userId ?? null;
}
