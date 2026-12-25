import { Doc } from "@/components/doc";
export const metadata = { title: "Article structure" };
export default function Page() {
  return <Doc title="Article structure" intro="A consistent structure helps readers find facts and helps software split articles into useful passages.">{`
## Parts of an article

1. **Title.** The common name of the topic, in sentence case. Add a short qualifier only when a name is ambiguous.
2. **Summary.** One or two sentences that define the topic. Search results, the API and \`llms.txt\` show it alone, so it must make sense by itself.
3. **Opening.** One to three paragraphs that explain what the topic is and why it matters.
4. **Sections.** Each covers one question under a clear heading.
5. **Sources.** Numbered, and cited in the text.

## Write for retrieval

AI systems often read one section without the rest of the article.

- Name the subject in each section instead of relying on "it" or "this".
- Give dates, places and units in full.
- Keep each section to one idea.
- State uncertainty and disagreement where they exist.

## Choose sources

Prefer peer-reviewed research, books from established publishers, official records and standards. Cite the original where you can, and include a DOI or web address so that others can check it.

An article without sources can be published, but it cannot be marked verified.

## Length

Say what is needed and stop. If a section grows into a topic of its own, give it a separate article and link to it.
`}</Doc>;
}
