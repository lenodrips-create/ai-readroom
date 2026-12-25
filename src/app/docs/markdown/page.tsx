import { Doc } from "@/components/doc";
import { site } from "@/lib/site";
export const metadata = { title: "Markdown format" };
export default function Page() {
  return <Doc title="Markdown format" intro="Articles use GitHub Flavored Markdown, plus a short form for citations.">{`
## Text

| Write | Result |
| --- | --- |
| \`**bold**\` | **bold** |
| \`*italic*\` | *italic* |
| \`[link](/wiki/markdown)\` | [link](/wiki/markdown) |
| \`\` \`code\` \`\` | \`code\` |

## Headings

Start sections with \`##\` and subsections with \`###\`. The article's title is added for you, so do not repeat it.

## Cite a source

Add the source in the editor's **Sources** section, then write its number where it supports the text:

\`\`\`text
The double helix was described in 1953.[@1]
\`\`\`

## Lists and tables

\`\`\`text
- An item
- Another item

| Column | Column |
| --- | --- |
| Cell | Cell |
\`\`\`

## Images

For readers' privacy, images load only from ${site.imageHosts.join(", ")}. Describe each image in its alternative text:

\`\`\`text
![A leaf seen under a microscope](https://upload.wikimedia.org/...)
\`\`\`

## Files with front matter

You can [submit a Markdown file](/new?from=markdown) that begins with details in YAML:

\`\`\`text
---
title: Photosynthesis
summary: How plants use light to make sugars.
category: science
tags: [biology, plants]
sources:
  - title: Primary Production of the Biosphere
    authors: Field, C. B. et al.
    publisher: Science
    published: "1998"
    doi: 10.1126/science.281.5374.237
---

The article starts here.[@1]
\`\`\`

## Not supported

HTML is removed when an article is shown.
`}</Doc>;
}
