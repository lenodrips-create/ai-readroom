import Link from "next/link";
import { ActionForm, Submit, TextArea, TextField } from "@/components/action-form";
import { Ago, PageTitle } from "@/components/ui";
import { articlePath, editPath, revisionPath } from "@/lib/site";
import { reasonLabels } from "@/lib/types";
import { getProfile, listRevisions } from "@/data/articles";
import { updateProfile } from "@/actions/account";
import { listReports, myDrafts } from "@/data/moderation";
import { requireViewer } from "@/data/viewer";
import type { ViewProps } from "./view";

const saved: Record<string, string> = { pending: "Submitted. A moderator will review it before it is published.", draft: "Draft saved. Only you and moderators can see it." };
const revisionState = { draft: "Draft", pending: "Waiting for review", approved: "Published", rejected: "Not published" };
const reportState = { open: "Open", reviewing: "Being reviewed", resolved: "Resolved", dismissed: "Closed without change" };

export default async function Account({ search: p }: ViewProps) {
  const viewer = await requireViewer("/account");
  const [profile, drafts, edits, reports] = await Promise.all([getProfile(viewer.username), myDrafts(), listRevisions({ author: viewer.username, limit: 20 }), listReports("mine")]);
  const message = typeof p.saved === "string" && Object.hasOwn(saved, p.saved) ? saved[p.saved] : null;
  const submissions = edits.items.filter((r) => r.status !== "approved" && r.reviewNote !== "Replaced by a newer submission from the same author.");
  return <>
    <PageTitle intro={<>Signed in as {viewer.email}. <Link href={`/contributors/${viewer.username}`}>View your public profile</Link>.</>}>Your account</PageTitle>
    {message && <p role="status" className="mb-6 border-l-3 border-good bg-[#eff6f1] px-4 py-2.5 text-good">{message}</p>}
    {viewer.suspended && <p className="notice mb-6">Your account is suspended. You can read, but not make changes.</p>}
    <div className="space-y-10">
      <section><h2 className="mb-3 text-[1.4rem]">Unpublished articles</h2>
        {drafts.length ? <ul>{drafts.map((a) => <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-hairline py-3"><Link href={editPath(a.slug)} className="font-read text-[1.125rem] font-semibold">{a.title}</Link><span className="text-[0.9rem] text-muted">{a.status === "draft" ? "Draft" : "Waiting for review"}, <Ago date={a.updatedAt} /></span></li>)}</ul> : <p className="text-muted">You have no drafts. <Link href="/new">Start an article</Link>.</p>}</section>
      {submissions.length > 0 && <section><h2 className="mb-3 text-[1.4rem]">Your submissions</h2>
        <ul>{submissions.map((r) => <li key={r.id} className="border-b border-hairline py-3"><Link href={revisionPath(r.articleSlug, r.number)} className="font-read text-[1.125rem] font-semibold">{r.title}</Link><p className="text-[0.9rem] text-muted">{revisionState[r.status]}{r.viaAgent && ", sent by your AI agent"}, <Ago date={r.createdAt} /></p>{r.reviewNote && <p className="notice mt-2">{r.reviewNote}</p>}</li>)}</ul></section>}
      {reports.items.length > 0 && <section><h2 className="mb-3 text-[1.4rem]">Your reports</h2>
        <ul>{reports.items.map((r) => <li key={r.id} className="border-b border-hairline py-3"><Link href={articlePath(r.articleSlug)}>{r.articleTitle}</Link>: {reasonLabels[r.reason]}<p className="text-[0.9rem] text-muted">{reportState[r.status]}, sent <Ago date={r.createdAt} /></p>{r.resolutionNote && <p className="notice mt-2">{r.resolutionNote}</p>}</li>)}</ul></section>}
      <section><h2 className="mb-4 text-[1.4rem]">Profile</h2>
        <ActionForm action={updateProfile} className="max-w-[38rem] space-y-5">
          <TextField name="displayName" label="Display name" defaultValue={viewer.displayName} required maxLength={80} />
          <TextField name="username" label="Username" defaultValue={viewer.username} required maxLength={30} hint="Changing this changes your profile’s address." />
          <TextArea name="bio" label="About you" defaultValue={profile?.bio} rows={4} maxLength={600} hint="Public. Mention what you know about and any conflicts of interest." />
          <TextField name="website" label="Website" type="url" defaultValue={profile?.website ?? ""} placeholder="https://" />
          <Submit>Save profile</Submit>
        </ActionForm></section>
      <section><h2 className="mb-2 text-[1.4rem]">Password</h2><Link href="/reset-password">Change your password</Link></section>
    </div>
  </>;
}
