import type { Metadata } from "next";
import { Live } from "@/components/live";
import { listCategories } from "@/data/articles";
import { configured } from "@/data/client";
import view from "@/views/category";
import { paths, prerender } from "../../prerender";

type Props = PageProps<"/categories/[slug]">;
export const generateStaticParams = () => paths("slug", async () => (await listCategories()).map((c) => c.slug));
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const c = configured ? (await listCategories()).find((x) => x.slug === slug) : null;
  return { title: c?.name ?? "Subject not found", description: c?.description };
}
export default async function Page(props: Props) {
  const params = await props.params;
  return <Live view="category" params={params}>{await prerender(view, params)}</Live>;
}
