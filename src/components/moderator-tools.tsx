import { type Article, verificationLabels, verificationStatuses } from "@/lib/types";
import { setArticleFlag, setVerification } from "@/server/actions/moderation";
import { ActionForm, SelectField, Submit, TextArea } from "./action-form";

export function ModeratorTools({ article }: { article: Article }) {
  const flags = [
    { flag: "featured", on: Boolean(article.featuredAt), set: "Feature on homepage", unset: "Stop featuring" },
    { flag: "protected", on: article.isProtected, set: "Protect from edits", unset: "Remove protection" },
    { flag: "archived", on: article.status === "archived", set: "Archive", unset: "Restore from archive", ask: article.status === "archived" ? undefined : "Archive this article? Readers will no longer see it. You can restore it later." },
  ];
  return (
    <details className="no-print mt-8 border border-line">
      <summary className="px-4 py-3 font-medium text-ink">Moderator tools</summary>
      <div className="grid gap-8 border-t border-line p-4 md:grid-cols-2">
        {article.status === "published" && (
          <ActionForm action={setVerification} className="space-y-4">
            <input type="hidden" name="articleId" value={article.id} /><input type="hidden" name="revisionId" value={article.revisionId ?? ""} />
            <SelectField name="status" label="Verification" defaultValue={article.verification} options={verificationStatuses.map((v) => ({ value: v, label: verificationLabels[v] }))} hint="Choose Verified only after checking this revision's claims against its sources." />
            <TextArea name="note" label="Note for readers" rows={3} defaultValue={article.verificationNote} />
            <Submit>Save verification</Submit>
          </ActionForm>
        )}
        <div className="space-y-3">
          {flags.map((f) => (
            <ActionForm key={f.flag} action={setArticleFlag} confirm={f.ask}>
              <input type="hidden" name="articleId" value={article.id} /><input type="hidden" name="flag" value={f.flag} /><input type="hidden" name="value" value={String(!f.on)} />
              <Submit className="btn btn-quiet">{f.on ? f.unset : f.set}</Submit>
            </ActionForm>
          ))}
        </div>
      </div>
    </details>
  );
}
