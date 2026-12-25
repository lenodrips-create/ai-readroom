// Fails if a file that git would upload contains a key, a password or a real .env file. Prints where, never the value.
// Usage: npm run check:secrets
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

if (!existsSync(".git")) { console.error("Run `git init` in this folder first, so git can say which files it would upload."); process.exit(1); }

const patterns = {
  "database address with a password": /postgres(?:ql)?:\/\/[^\s:@/"'`]+:([^\s@"'`]+)@(?!127\.0\.0\.1|localhost)/,
  "Supabase key": /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{16,}|\bsbp_[a-f0-9]{30,}/,
  "signed token": /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}/,
  "private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  "access token": /\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}|\bsk-[A-Za-z0-9_-]{30,}|\bAKIA[A-Z0-9]{16}\b/,
  "filled-in secret": /^(?:RATE_LIMIT_SECRET|EMBEDDINGS_SECRET|EMBED_SECRET)=["']?[^\s"'$<]{16,}/m,
};
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" }).split("\0").filter((f) => f && existsSync(f));
const problems = [];
for (const file of files) {
  if (/(^|\/)\.env/.test(file) && !/\.env\.(example|development)$/.test(file)) problems.push(`${file}: settings file that must not be uploaded`);
  const text = readFileSync(file, "utf8");
  for (const [name, pattern] of Object.entries(patterns)) {
    const at = text.search(pattern);
    if (at >= 0) problems.push(`${file}:${text.slice(0, at).split("\n").length}: ${name}`);
  }
}
console.log(problems.length ? `Do not upload yet:\n${problems.join("\n")}` : `No secrets found in ${files.length} files.`);
process.exit(problems.length ? 1 : 0);
