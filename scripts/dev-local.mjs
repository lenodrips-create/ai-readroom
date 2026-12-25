// Runs everything needed for local development: database, sign-in stand-in, starter articles, then Next.js.
// Usage: npm run dev:local
import { spawn } from "node:child_process";

const env = { ...process.env, DATABASE_URL: "postgres://postgres:postgres@127.0.0.1:54322/postgres" };
const node = (args, options = {}) => spawn(process.execPath, args, { env, stdio: "inherit", ...options });
const stack = node(["scripts/dev-stack.mjs", ...process.argv.slice(2)], { stdio: ["ignore", "pipe", "inherit"] });
let next;
const stop = () => { next?.kill("SIGTERM"); stack.kill("SIGTERM"); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
stack.on("exit", (code) => { next?.kill("SIGTERM"); process.exitCode = code ?? 0; });
let started = false;
stack.stdout.on("data", (chunk) => {
  process.stdout.write(chunk);
  if (started || !String(chunk).includes("ready:")) return;
  started = true;
  node(["scripts/seed.mjs"]).on("exit", (code) => {
    if (code) return stop();
    next = node(["node_modules/next/dist/bin/next", "dev"]);
    next.on("exit", () => stack.kill("SIGTERM"));
  });
});
