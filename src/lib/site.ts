export const site = {
  name: "AI Readroom",
  tagline: "An open encyclopedia for people and AI",
  description:
    "An open, collaborative encyclopedia. Every article is sourced, versioned and available as Markdown, JSON and through MCP.",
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
} as const;

export const absoluteUrl = (path: string) => `${site.url}${path}`;
export const articlePath = (slug: string) => `/wiki/${slug}`;
