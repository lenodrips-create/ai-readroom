import { ReviewQueue } from "@/components/review-queue";
import { requireAdmin } from "@/server/viewer";

export default async function AdminReview({ searchParams }: PageProps<"/admin/review">) {
  const viewer = await requireAdmin("/admin/review");
  return <ReviewQueue viewer={viewer} params={await searchParams} base="/admin/review" />;
}
