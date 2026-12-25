import { Doc } from "@/components/doc";
export const metadata = { title: "Privacy" };
export default function Page() {
  return <Doc title="Privacy" intro="What this site stores, and what other people can see.">{`
## Reading

You can read without an account. The site has no advertising and no analytics scripts.

To limit abuse, the server counts requests using a scrambled form of your IP address. It does not store the address itself in its database. Counts are cleared regularly. The companies that host the site may keep their own short-term logs.

Some articles show images from Wikimedia. Your browser requests those directly.

## Accounts

We store your email address, a protected form of your password, and what you add to your profile. Supabase provides sign-in. We set cookies only to keep you signed in.

## Public information

Your username, display name, profile, role and published edits are public, and edits remain in article histories. Your email address is never shown.

Moderators can see who sent a report. Individual ratings are not shown to anyone else, only the average.
`}</Doc>;
}
