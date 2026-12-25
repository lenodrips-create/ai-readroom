import { reviewQueue } from "@/components/review-queue";
import { PageTitle } from "@/components/ui";
import { requireModerator } from "@/data/viewer";
import type { ViewProps } from "./view";

export default async function Moderation({ search }: ViewProps) {
  await requireModerator("/moderation");
  return <><PageTitle>Moderation</PageTitle>{await reviewQueue(search, "/moderation")}</>;
}
