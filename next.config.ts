import type { NextConfig } from "next";

// The site is a set of static files on GitHub Pages. The browser talks to Supabase directly.
const { SUPABASE_URL = "", SUPABASE_PUBLISHABLE_KEY = "", NEXT_PUBLIC_SITE_URL = "http://localhost:3000" } = process.env;
// Whatever is set here ends up in the page, so refuse a key that would bypass the database's rules.
const role = /^eyJ/.test(SUPABASE_PUBLISHABLE_KEY) ? JSON.parse(Buffer.from(SUPABASE_PUBLISHABLE_KEY.split(".")[1], "base64url").toString()).role : null;
if (SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_") || role === "service_role") throw new Error("SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable one.");

const config: NextConfig = {
  // The development server also has to show articles written since it started, which an export cannot.
  output: process.env.NODE_ENV === "production" ? "export" : undefined,
  basePath: new URL(NEXT_PUBLIC_SITE_URL).pathname.replace(/\/$/, ""),
  trailingSlash: true,
  agentRules: false,
  experimental: { agentUpgrade: false },
  env: { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, BUILT_AT: new Date().toISOString() },
};
export default config;
