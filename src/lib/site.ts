export const site = {
  name: "AI Readroom",
  tagline: "An open encyclopedia for people and AI",
  description: "An open, collaborative encyclopedia. Every article is sourced, versioned and available as Markdown and JSON.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  license: {
    name: "Creative Commons Attribution-ShareAlike 4.0 International",
    short: "CC BY-SA 4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  /** The public code repository, linked from the top bar. */
  githubUrl: "https://github.com/lenodrips-create/ai-readroom",
  /** Address of the payment page. While empty, the donate page says online donations are not open yet. */
  donateUrl: "",
  /** Hosts whose images may be shown in articles. Also enforced by the Content-Security-Policy. */
  imageHosts: ["upload.wikimedia.org"],
  /** When this copy of the site was built. Downloadable files are as old as this. */
  builtAt: new Date(process.env.BUILT_AT || Date.now()),
} as const;

/** Pages are folders on the static host, so their addresses end in a slash. Files keep their name. */
const withSlash = (path: string) => {
  const [, p, rest] = /^([^?#]*)(.*)$/.exec(path)!;
  return (p.endsWith("/") || /\.\w+$/.test(p) ? p : `${p}/`) + rest;
};
export const absoluteUrl = (path: string) => site.url + withSlash(path);
/** A same-site address for plain <a>, <img> and <form>. Next's <Link> adds the site's base path by itself. */
export const href = (path: string) => new URL(site.url).pathname.replace(/\/$/, "") + withSlash(path);

export const articlePath = (slug: string) => `/wiki/${slug}`;
export const rawPath = (slug: string, type: "md" | "json") => `/raw/${slug}.${type}`;
// These pages show whichever article the address names, so they work for articles newer than the last build.
export const editPath = (slug: string) => `/edit?article=${slug}`;
export const historyPath = (slug: string) => `/history?article=${slug}`;
export const reportPath = (slug: string) => `/report?article=${slug}`;
export const revisionPath = (slug: string, number: number | null) => `/revision?article=${slug}&number=${number}`;
export const comparePath = (slug: string, to: number) => `/compare?article=${slug}&to=${to}`;
