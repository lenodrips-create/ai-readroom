// Runs after `next build`. Adds a Content-Security-Policy to every page, because GitHub Pages cannot send headers.
// Each inline script is allowed by its hash, so a script that someone else manages to insert will not run.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });
const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";
let pages = 0;
for (const file of readdirSync("out", { recursive: true }).map(String)) {
  // Stand-ins that `paths` in src/app/prerender.ts makes for empty lists.
  if (/(^|\/)none$/.test(file)) { rmSync(`out/${file}`, { recursive: true, force: true }); continue; }
  if (!file.endsWith(".html")) continue;
  let html;
  try { html = readFileSync(`out/${file}`, "utf8"); } catch (e) { if (e.code === "ENOENT") continue; throw e; }
  const hashes = new Set();
  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!/\ssrc=/.test(attributes) && !/ld\+json/.test(attributes) && code) hashes.add(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
  }
  const csp = ["default-src 'self'", `script-src 'self' ${[...hashes].join(" ")}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: https://upload.wikimedia.org",
    "font-src 'self'", `connect-src 'self' ${supabase}`.trim(), "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join("; ");
  const done = html.replace(/<head\b[^>]*>/, (head) => `${head}<meta http-equiv="Content-Security-Policy" content="${csp}"/>`);
  if (done === html) throw new Error(`${file} has no <head>`);
  writeFileSync(`out/${file}`, done);
  pages++;
}
console.log(`Added a content security policy to ${pages} pages.`);
