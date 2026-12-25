import type { Metadata } from "next";
import { Live } from "@/components/live";
import { getProfile, listProfiles } from "@/data/articles";
import { configured } from "@/data/client";
import view from "@/views/contributor";
import { paths, prerender } from "../../prerender";

type Props = PageProps<"/contributors/[username]">;
export const generateStaticParams = () => paths("username", async () => (await listProfiles({ activeOnly: true, limit: 100, offset: 0 })).items.map((p) => p.username));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = configured ? await getProfile((await params).username) : null;
  return { title: p?.displayName ?? "Contributor not found" };
}
export default async function Page(props: Props) {
  const params = await props.params;
  return <Live view="contributor" params={params}>{await prerender(view, params)}</Live>;
}
