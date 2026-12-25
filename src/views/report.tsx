import { ActionForm, SelectField, Submit, TextArea, TextField } from "@/components/action-form";
import { ArticleTabs } from "@/components/article-tabs";
import { PageTitle } from "@/components/ui";
import { reportPath } from "@/lib/site";
import { reasonLabels, reportReasons } from "@/lib/types";
import { getArticle } from "@/data/articles";
import { submitReport } from "@/actions/articles";
import { NotFound, requireViewer } from "@/data/viewer";
import type { ViewProps } from "./view";

export default async function ReportPage({ search: p }: ViewProps) {
  const slug = p.article ?? "";
  await requireViewer(reportPath(slug));
  const a = await getArticle(slug);
  if (!a) throw new NotFound();
  return <>
    <ArticleTabs slug={slug} current="report" />
    <PageTitle intro="Tell moderators about false claims, missing sources or other problems. Only moderators can see your report.">Report a problem: {a.title}</PageTitle>
    <ActionForm action={submitReport} hideOnSuccess className="max-w-[44rem] space-y-5">
      <input type="hidden" name="articleId" value={a.id} />
      <SelectField name="reason" label="What is wrong?" options={reportReasons.map((r) => ({ value: r, label: reasonLabels[r] }))} />
      <TextArea name="quote" label="Passage (optional)" hint="Copy the sentence with the problem." rows={3} maxLength={1000} />
      <TextArea name="details" label="Details" hint="What is wrong, and what should it say?" rows={6} required minLength={10} maxLength={4000} />
      <TextField name="evidenceUrl" label="Link to evidence (optional)" type="url" placeholder="https://" />
      <Submit>Send report</Submit>
    </ActionForm>
  </>;
}
