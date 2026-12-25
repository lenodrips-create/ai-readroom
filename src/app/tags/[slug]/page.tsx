import type { Metadata } from "next";
import { Live } from "@/components/live";
import { listTags } from "@/data/articles";
import { tagLabel } from "@/lib/format";
import view from "@/views/tag";
import { paths, prerender } from "../../prerender";

type Props = PageProps<"/tags/[slug]">;
export const generateStaticParams = () => paths("slug", async () => (await listTags()).map((t) => t.slug));
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: `Tag: ${tagLabel((await params).slug)}` });
export default async function Page(props: Props) {
  const params = await props.params;
  return <Live view="tag" params={params}>{await prerender(view, params)}</Live>;
}
