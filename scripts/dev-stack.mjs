// Local stand-in for Supabase, for development and tests only. No Docker or account needed.
//  - PostgreSQL (PGlite with pgvector) on port 54322, stored in .local-db/
//  - The parts of the Supabase Auth API this app uses, on port 54321. Emails are printed here.
// Usage: node scripts/dev-stack.mjs [--fresh] [--memory]
import { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { vector } from "@electric-sql/pglite-pgvector";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import postgres from "postgres";

const memory = process.argv.includes("--memory");
if (process.argv.includes("--fresh")) rmSync(".local-db", { recursive: true, force: true });
if (!memory) mkdirSync(".local-db", { recursive: true });
const db = await PGlite.create({ dataDir: memory ? undefined : ".local-db/data", extensions: { vector, pg_trgm } });
await db.exec(readFileSync("supabase/local/bootstrap.sql", "utf8"));
await db.exec("create schema if not exists local_dev; create table if not exists local_dev.migrations (name text primary key)");
for (const name of readdirSync("supabase/migrations").sort()) {
  if ((await db.query("select 1 from local_dev.migrations where name = $1", [name])).rows.length) continue;
  await db.exec(readFileSync(`supabase/migrations/${name}`, "utf8"));
  await db.query("insert into local_dev.migrations values ($1)", [name]);
  console.log(`applied ${name}`);
}

const key = randomBytes(32);
const refresh = new Map(); const codes = new Map();
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const sign = (data) => createHmac("sha256", key).update(data).digest("base64url");
const hash = (pw, salt = randomBytes(16).toString("hex")) => `${salt}:${scryptSync(pw, salt, 32).toString("hex")}`;
const check = (pw, stored) => timingSafeEqual(Buffer.from(hash(pw, stored.split(":")[0])), Buffer.from(stored));
const userJson = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, email_confirmed_at: u.created_at, app_metadata: { provider: "email" }, user_metadata: u.raw_user_meta_data, identities: [], created_at: u.created_at });
function session(u) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", exp, session_id: randomUUID() })}`;
  const refresh_token = randomBytes(24).toString("base64url");
  refresh.set(refresh_token, u.id);
  return { access_token: `${body}.${sign(body)}`, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token, user: userJson(u) };
}
// Queries go through the socket server, in transactions, so they wait their turn behind the app's.
// Calling `db` directly would cut into whatever transaction is open.
const sql = postgres("postgres://postgres:postgres@127.0.0.1:54322/postgres", { max: 1, prepare: false, fetch_types: false });
const find = (col, v) => sql.begin(async (tx) => (await tx`select id, email, encrypted_password, raw_user_meta_data, created_at from auth.users where ${tx(col)} = ${v}`)[0]);
async function bearer(req) {
  const [h, p, s] = (req.headers.authorization ?? "").replace(/^Bearer /i, "").split(".");
  if (!s || sign(`${h}.${p}`) !== s) return null;
  const c = JSON.parse(Buffer.from(p, "base64url"));
  return c.exp > Date.now() / 1000 ? find("id", c.sub) : null;
}
const error = (status, code, msg) => [status, { code: status, error_code: code, msg }];

async function handle(req, url, body) {
  const path = url.pathname.replace("/auth/v1", "");
  const email = String(body.email ?? "").toLowerCase();
  if (path === "/signup") {
    if (await find("email", email)) return error(422, "user_already_exists", "User already registered");
    await sql.begin((tx) => tx`insert into auth.users (email, encrypted_password, raw_user_meta_data) values (${email}, ${hash(body.password)}, ${tx.json(body.data ?? {})})`);
    return [200, session(await find("email", email))];
  }
  if (path === "/token") {
    const grant = url.searchParams.get("grant_type");
    if (grant === "password") {
      const u = await find("email", email);
      return u && check(body.password, u.encrypted_password) ? [200, session(u)] : error(400, "invalid_credentials", "Invalid login credentials");
    }
    if (grant === "refresh_token") {
      const id = refresh.get(body.refresh_token); const u = id && (await find("id", id));
      return u ? [200, session(u)] : error(400, "refresh_token_not_found", "Invalid refresh token");
    }
    const c = codes.get(body.auth_code); codes.delete(body.auth_code);
    const ok = c && createHash("sha256").update(body.code_verifier ?? "").digest("base64url") === c.challenge;
    return ok ? [200, session(await find("id", c.id))] : error(400, "bad_code_verifier", "Invalid code");
  }
  if (path === "/user") {
    const u = await bearer(req);
    if (!u) return error(401, "bad_jwt", "Invalid token");
    if (req.method === "PUT" && body.password) await sql.begin((tx) => tx`update auth.users set encrypted_password = ${hash(body.password)} where id = ${u.id}`);
    return [200, userJson(u)];
  }
  if (path === "/recover") {
    const u = await find("email", email);
    if (u) {
      const code = randomUUID(); codes.set(code, { id: u.id, challenge: body.code_challenge });
      const link = new URL(url.searchParams.get("redirect_to")); link.searchParams.set("code", code);
      console.log(`\n[email to ${email}] Reset your password: ${link}\n`);
    }
    return [200, {}];
  }
  if (path === "/logout") return [204, null];
  return error(404, "not_found", "Not implemented by the local stand-in");
}

const http = createServer(async (req, res) => {
  let raw = ""; for await (const c of req) raw += c;
  let out;
  try { out = await handle(req, new URL(req.url, "http://localhost"), raw ? JSON.parse(raw) : {}); }
  catch (e) { console.error(e); out = error(500, "unexpected_failure", "Local stand-in failed"); }
  res.writeHead(out[0], { "content-type": "application/json" }).end(out[1] ? JSON.stringify(out[1]) : undefined);
});
const socket = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 54322, maxConnections: 20 });
await socket.start();
http.listen(54321, "127.0.0.1", () => console.log("ready: postgres on 54322, auth on 54321"));
let stopping = false;
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, async () => { if (stopping) return; stopping = true; http.close(); await sql.end({ timeout: 1 }); await socket.stop(); await db.close(); process.exit(0); });
