import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { site } from "@/lib/site";

/** Sets a per-request Content-Security-Policy and keeps the Supabase session cookie fresh. */
export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", `img-src 'self' data: ${site.imageHosts.map((h) => `https://${h}`).join(" ")}`,
    "font-src 'self'", `connect-src 'self'${dev ? " ws:" : ""}`, "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join("; ");
  request.headers.set("x-nonce", nonce);
  request.headers.set("content-security-policy", csp);
  let response = NextResponse.next({ request });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (url && key && request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const client = createServerClient(url, key, { cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all) => {
        all.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    } });
    // A failed refresh must not take the site down. The page then treats the visitor as signed out.
    try { await client.auth.getUser(); } catch (e) { console.error("[readroom] session refresh failed", e); }
  }
  response.headers.set("content-security-policy", csp);
  return response;
}
export const config = {
  matcher: [{ source: "/((?!api/|mcp|datasets/|_next/static|_next/image|llms.txt|robots.txt|sitemap.xml|.*\\.(?:svg|png|ico|md)$).*)",
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] }],
};
