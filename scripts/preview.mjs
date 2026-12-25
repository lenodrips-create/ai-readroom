// Serves the built site in out/ the way GitHub Pages does: under its base path, with 404.html for unknown addresses.
// Usage: npm run build && npm run preview
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });
const site = new URL(process.env.PREVIEW_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
const base = site.pathname.replace(/\/$/, "");
const port = Number(process.env.PORT ?? 4000);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".woff2": "font/woff2", ".md": "text/markdown; charset=utf-8", ".csv": "text/csv" };
const kind = (path) => stat(path).then((s) => (s.isDirectory() ? "folder" : "file"), () => null);

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://localhost");
  let path = pathname.startsWith(`${base}/`) ? join("out", normalize(decodeURIComponent(pathname.slice(base.length)))) : "";
  if (path && (await kind(path)) === "folder") {
    if (!pathname.endsWith("/")) return res.writeHead(301, { location: `${pathname}/${search}` }).end();
    path = join(path, "index.html");
  }
  const found = path && (await kind(path)) === "file";
  const file = found ? path : "out/404.html";
  res.writeHead(found ? 200 : 404, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(await readFile(file));
}).listen(port, "127.0.0.1", () => console.log(`Open http://localhost:${port}${base}/`));
