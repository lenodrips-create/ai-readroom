import type { Metadata } from "next";
import Link from "next/link";
import { Editor } from "@/components/editor";
import { PageTitle } from "@/components/ui";
import { listCategories } from "@/server/articles";
import { requireViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "New article", robots: { index: false } };
export default async function NewArticle({ searchParams }: PageProps<"/new">) {
  const p = await searchParams;
  const viewer = await requireViewer(p.from === "markdown" ? "/new?from=markdown" : "/new");
  const categories = await listCategories();
  if (viewer.suspended) return <PageTitle intro="Your account is suspended, so you can't add or edit articles.">New article</PageTitle>;
  const subject = categories.find((c) => c.slug === p.subject);
  return <>
    <PageTitle intro={<>Search first to check the article doesn’t exist. The <Link href="/docs/article-structure">article structure guide</Link> explains what to include.</>}>New article</PageTitle>
    <Editor categories={categories} canDraft canPublish={viewer.role !== "contributor"} startWithImport={p.from === "markdown"}
      initial={{ title: typeof p.title === "string" ? p.title.slice(0, 160) : "", summary: "", content: "", categoryId: subject ? String(subject.id) : "", tags: "", sources: [] }} />
  </>;
}
