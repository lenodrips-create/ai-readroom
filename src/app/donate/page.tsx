import type { Metadata } from "next";
import Link from "next/link";
import { ArticleBody } from "@/components/article-body";
import { PageTitle } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Donate", description: `Help pay the running costs of ${site.name}.` };

export default function DonatePage() {
  return (
    <div className="max-w-[54rem]">
      <PageTitle intro={`${site.name} is free to read and carries no advertising. Donations help pay to keep it online.`}>Donate</PageTitle>
      {site.donateUrl
        ? <a href={site.donateUrl} className="btn">Donate online</a>
        : <p className="font-read text-[1.125rem]">Online donations are not open yet.</p>}
      <div className="mt-8"><ArticleBody content={`
## What donations pay for

- Hosting for the website, API and downloads
- The database that stores articles and their full history
- Search, and the email used for accounts

## Editorial independence

Donating does not change what an article says, how it is reviewed or whether it is featured.

## Help without money

- [Write an article](/new) on a subject that is missing.
- [Check an article](/articles) against its sources, and fix what is wrong.
- Use **Report a problem** on any article to tell moderators about a false claim.
`} /></div>
      <p className="mt-8 text-muted">New to editing? Read the <Link href="/docs/contributing">contributing guide</Link>.</p>
    </div>
  );
}
