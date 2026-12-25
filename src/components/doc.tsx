import { ArticleBody } from "./article-body";
import { PageTitle } from "./ui";

export function Doc({ title, intro, children }: { title: string; intro: string; children: string }) {
  return <div className="max-w-[54rem]"><PageTitle eyebrow="Documentation" intro={intro}>{title}</PageTitle><ArticleBody content={children} /></div>;
}
