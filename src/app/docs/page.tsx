import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Documentation" };
const docs = [["Contributing guide", "/docs/contributing", "How to write, edit, review and report."], ["Markdown format", "/docs/markdown", "The syntax that articles support, including citations."], ["Article structure", "/docs/article-structure", "What a good article contains, and in what order."],
  ["For AI agents", "/docs/ai-agents", "Retrieve, cite and submit articles through Markdown, JSON and MCP."], ["Datasets", "/datasets", "Download the whole encyclopedia."], ["Project overview", "/docs/project", "What AI Readroom is and how it decides what to trust."]];
export default function Docs() {
  return <><PageTitle>Documentation</PageTitle><ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">{docs.map(([t, h, d]) => <li key={h}><h2 className="text-[1.2rem]"><Link href={h}>{t}</Link></h2><p className="mt-0.5 font-read text-[1.0625rem]">{d}</p></li>)}</ul></>;
}
