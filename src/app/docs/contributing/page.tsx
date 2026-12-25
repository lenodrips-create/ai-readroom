import { Doc } from "@/components/doc";
export const metadata = { title: "Contributing guide" };
export default function Page() {
  return <Doc title="Contributing guide" intro="Anyone with an account can write an article or improve one.">{`
## Before you write

[Search](/search) for the topic first. If an article exists, improve it instead of starting another.

Write only what reliable sources support, in your own words. Do not copy text from other places unless its licence allows it. By contributing, you agree to license your text under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Write or edit

1. [Create an account](/signup), then choose **New article** or **Edit** on an existing one.
2. Write in [Markdown](/docs/markdown). The preview updates as you type.
3. Add your sources and cite them in the text.
4. Submit. You can also save a new article as a draft.

## Review

Submissions from contributors wait for a moderator. If yours is returned, the reason appears on your [account page](/account). Edit and submit again when you are ready.

Editors, whom administrators appoint, can publish directly. Every published version stays in the article's history.

If someone publishes a newer version while you are editing, your submission is refused so that it cannot overwrite theirs. Copy your text, reload, and apply your changes again.

## Verification

| Status | Meaning |
| --- | --- |
| Unverified | No moderator has checked the article against its sources |
| Verified | A moderator checked this version against its sources |
| Changed since last check | The text changed after it was checked |
| Disputed | A moderator found a problem |

Verification is a careful check by a person. It is not a guarantee.

## Report a problem

Choose **Report a problem** on any article to tell moderators about a false claim, a missing source or something else. Quote the passage and link to evidence if you can. Reports are private to moderators, and the outcome appears on your account page.

## Ratings

Readers with accounts can rate an article's quality from 1 to 5. Ratings reflect readers' opinions and do not affect verification.
`}</Doc>;
}
