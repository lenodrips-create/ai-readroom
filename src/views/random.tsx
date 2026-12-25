import { getTotals, listArticles } from "@/data/articles";
import { Redirect } from "@/data/viewer";
import { articlePath } from "@/lib/site";

export default async function Random(): Promise<never> {
  const { articles } = await getTotals();
  const { items } = await listArticles({ limit: 1, offset: Math.floor(Math.random() * articles) });
  throw new Redirect(items[0] ? articlePath(items[0].slug) : "/articles");
}
