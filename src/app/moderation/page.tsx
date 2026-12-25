import type { Metadata } from "next";
import { ReviewQueue } from "@/components/review-queue";
import { PageTitle } from "@/components/ui";
import { requireModerator } from "@/server/viewer";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };
export default async function Moderation({ searchParams }: PageProps<"/moderation">) {
  const viewer = await requireModerator("/moderation");
  return <><PageTitle>Moderation</PageTitle><ReviewQueue viewer={viewer} params={await searchParams} base="/moderation" /></>;
}
