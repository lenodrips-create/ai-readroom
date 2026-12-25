import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleTabs } from "@/components/article-tabs";
import { Editor } from "@/components/editor";
import { PageTitle } from "@/components/ui";
import { articlePath } from "@/lib/site";
import { getArticle, getRevision, listCategories } from "@/server/articles";
import { canModerate, requireViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Edit article", robots: { index: false } };
export default async function Edit({ params }: PageProps<"/wiki/[slug]/edit">) {
  const { slug } = await params;
  const viewer = await requireViewer(`${articlePath(slug)}/edit`);
  const [a, categories] = await Promise.all([getArticle(slug, viewer.id), listCategories()]);
  if (!a) notFound();
  const blocked = viewer.suspended ? "Your account is suspended, so you can't edit." : a.status === "archived" ? "This article is archived and can't be edited."
    : a.isProtected && !canModerate(viewer) ? "This article is protected. Only moderators can edit it. You can still report a problem." : null;
  // Tags and sources of an unpublished article live on its revision until it is approved.
  const draft = a.status !== "published" && a.revisionId ? await getRevision(viewer.id, { id: a.revisionId }) : null;
  return <>
    <ArticleTabs slug={slug} current="edit" />
    <PageTitle>Edit: {a.title}</PageTitle>
    {blocked ? <p className="notice">{blocked}</p> : <Editor key={a.revisionId} categories={categories} articleId={a.id} baseRevisionId={a.revisionId ?? undefined} canPublish={viewer.role !== "contributor"} canDraft={a.status === "draft" || a.status === "pending"}
      initial={{ title: a.title, summary: a.summary, content: a.content, categoryId: String(a.categoryId ?? ""), tags: (draft?.tags ?? a.tags).join(", "), sources: draft?.sources ?? a.sources }} />}
  </>;
}
