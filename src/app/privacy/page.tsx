import { Doc } from "@/components/doc";
export const metadata = { title: "Privacy" };
export default function Page() {
  return <Doc title="Privacy" intro="What this site stores, and what other people can see.">{`
## Reading

You can read without an account. The site has no advertising and no analytics scripts.

GitHub hosts the pages, and Supabase provides the database and search. Your browser connects to both, so both receive your IP address and may keep their own logs. We do not store it.

Some articles show images from Wikimedia. Your browser requests those directly.

## Accounts

We store your email address, a protected form of your password, and what you add to your profile. Supabase provides sign-in. Your browser keeps a sign-in key in its storage until you sign out. The site sets no cookies.

To limit abuse, we count how often each account saves, rates and reports.

## Public information

Your username, display name, profile, role and published edits are public, and edits remain in article histories. Your email address is never shown.

Moderators can see who sent a report. Individual ratings are not shown to anyone else, only the average.
`}</Doc>;
}
