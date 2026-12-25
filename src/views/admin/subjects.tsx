import { ActionForm, Submit } from "@/components/action-form";
import { plural } from "@/lib/format";
import type { Category } from "@/lib/types";
import { listCategories } from "@/data/articles";
import { adminView } from "./frame";
import { deleteCategory, saveCategory } from "@/actions/moderation";

function Fields({ c, next }: { c?: Category; next?: number }) {
  const name = c?.name ?? "new subject";
  return <>
    {c && <><input type="hidden" name="categoryId" value={c.id} /><input type="hidden" name="slug" value={c.slug} /></>}
    <input className="field sm:w-52" name="name" required maxLength={80} defaultValue={c?.name} placeholder="Name" aria-label={`Name of ${name}`} />
    <input className="field min-w-56 flex-1" name="description" maxLength={500} defaultValue={c?.description} placeholder="Description" aria-label={`Description of ${name}`} />
    <input className="field w-24" name="position" type="number" min={0} required defaultValue={c?.position ?? next} aria-label={`Order of ${name}`} />
  </>;
}
export default adminView("/admin/subjects", async () => {
  const categories = await listCategories();
  return <>
    <p className="mb-5 max-w-[65ch] font-read text-[1.0625rem]">Subjects appear in order of their number. The first seven show in the sidebar, and the first six on the homepage.</p>
    <ul>{categories.map((c) => <li key={c.id} className="border-b border-hairline py-4">
      <ActionForm action={saveCategory} className="flex flex-wrap items-center gap-3 [&>p]:mb-0 [&>p]:basis-full"><Fields c={c} /><Submit className="btn btn-quiet btn-small">Save</Submit></ActionForm>
      <div className="mt-2 flex items-center gap-5 text-[0.9rem] text-muted">{plural(c.articleCount, "article")}{c.articleCount === 0 && <ActionForm action={deleteCategory} confirm={`Delete “${c.name}”?`}><input type="hidden" name="categoryId" value={c.id} /><Submit className="text-link hover:underline">Delete</Submit></ActionForm>}</div>
    </li>)}</ul>
    <h2 className="mt-8 mb-3 text-[1.3rem]">Add a subject</h2>
    <ActionForm key={categories.length} action={saveCategory} className="flex flex-wrap items-center gap-3 [&>p]:mb-0 [&>p]:basis-full"><Fields next={(categories.at(-1)?.position ?? 0) + 10} /><Submit>Add subject</Submit></ActionForm>
  </>;
});
