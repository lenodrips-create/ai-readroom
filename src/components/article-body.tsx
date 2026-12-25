import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { remarkCitations } from "@/lib/markdown";
import { href as siteHref, site } from "@/lib/site";

const allowedImage = (src: unknown): src is string => {
  try { const u = new URL(String(src)); return u.protocol === "https:" && (site.imageHosts as readonly string[]).includes(u.hostname); } catch { return false; }
};
const components: Components = {
  a: ({ href = "", children }) => {
    if (href.startsWith("#source-")) return <a className="cite" href={href} aria-label={`Source ${href.slice(8)}`}>{children}</a>;
    if (/^\/[^/].*\.\w+$/.test(href)) return <a href={siteHref(href)}>{children}</a>;
    if (/^[/#](?!\/)/.test(href)) return <Link href={href}>{children}</Link>;
    return <a href={href} rel="nofollow ugc noopener">{children}</a>;
  },
  // eslint-disable-next-line @next/next/no-img-element -- contributor images come from allowed external hosts
  img: ({ src, alt = "" }) => allowedImage(src) ? <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" /> : <span className="hint">[Image not shown: {alt || "unsupported host"}]</span>,
  table: ({ children }) => <div className="table-scroll" tabIndex={0} role="region" aria-label="Table"><table>{children}</table></div>,
  // The page title is the only first-level heading.
  h1: ({ id, children }) => <h2 id={id}>{children}</h2>,
};

/** Renders contributor Markdown. Raw HTML is never rendered, and the result is sanitised before headings get ids. */
export function ArticleBody({ content, sourceCount = 0, className = "" }: { content: string; sourceCount?: number; className?: string }) {
  return (
    <div className={`prose ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, [remarkCitations, { sourceCount }]]} rehypePlugins={[[rehypeSanitize, defaultSchema], rehypeSlug]} components={components}>{content}</ReactMarkdown>
    </div>
  );
}
