"use client";
import Link from "next/link";
import { listCategories } from "@/data/articles";
import type { Category } from "@/lib/types";
import { useData } from "./use-data";

function sections(categories: Category[]) {
  const top = categories.slice(0, 7).map((c) => [c.name, `/categories/${c.slug}`] as const);
  return [
    { title: "Explore", links: [["All articles", "/articles"], ["Featured articles", "/featured"], ["By subject", "/categories"], ["A–Z index", "/articles/a-z"]] },
    { title: "Recent changes", links: [["All changes", "/recent"], ["New articles", "/recent?show=new"], ["Updated articles", "/recent?show=updated"]] },
    { title: "Topics", tight: true, links: [...top, ["More topics…", "/categories"]] },
    { title: "Documentation", links: [["Contributing guide", "/docs/contributing"], ["Markdown format", "/docs/markdown"], ["Article structure", "/docs/article-structure"], ["For AI agents", "/docs/ai-agents"], ["Project overview", "/docs/project"]] },
  ] as { title: string; tight?: boolean; links: (readonly [string, string])[] }[];
}

/** `categories` are from when the site was built. The browser then loads the current ones. */
export function SideNav({ categories: built }: { categories: Category[] }) {
  const categories = useData(listCategories, built);
  return (
    <nav aria-label="Site" className="text-[1.06rem]">
      {sections(categories).map((s) => (
        <section key={s.title} className="border-b border-line pb-5 not-first:pt-4 last:border-b-0">
          <h2 className="mb-1.5 text-[1.3rem]">{s.title}</h2>
          <ul className={s.tight ? "leading-[1.6]" : "leading-[1.78]"}>
            {s.links.map(([label, href]) => <li key={label}><Link href={href} className="inline-block py-px">{label}</Link></li>)}
          </ul>
        </section>
      ))}
    </nav>
  );
}
