const messages: Record<string, string> = {
  not_authenticated: "Sign in to do this.",
  account_suspended: "Your account is suspended, so you can't make changes.",
  forbidden: "Your account doesn't have permission to do this.",
  not_found: "That item no longer exists, or you can't see it.",
  invalid_sources: "Check your sources. Each needs a title, and links must start with http:// or https://.",
  invalid_tags: "Check your tags. Use up to 12, with letters, numbers and hyphens.",
  invalid_article: "Check the title, summary and text, then try again.",
  article_too_short: "Write a summary of at least 20 characters and an article of at least 100 before submitting.",
  slug_taken: "An article with this title already exists. Edit that one, or choose a more specific title.",
  article_archived: "This article is archived and can't be edited.",
  article_protected: "This article is protected. Only moderators can edit it.",
  edit_conflict: "Someone published a newer version while this was open. Copy your text, reload the page, and apply your changes again.",
  already_reviewed: "This submission has already been reviewed.",
  already_current: "That is already the current version.",
  already_reported: "There is already an open report from this person for the same reason.",
  sources_required: "An article needs at least one source before it can be marked verified.",
  not_published: "This only works on articles that have been published.",
  note_required: "Add a short note explaining the decision.",
  username_taken: "That username is taken.",
  invalid_profile: "Check your profile details, then try again.",
  cannot_change_self: "You can't change your own access. Ask another administrator.",
  category_in_use: "Move this category's articles to another category before deleting it.",
  category_exists: "A category with that name already exists.",
  invalid_category: "Check the category details, then try again.",
  invalid_score: "Choose a rating from 1 to 5.",
  too_many_tokens: "You can have up to 5 tokens. Revoke one you no longer use.",
  invalid_token_name: "Give the token a name of up to 60 characters.",
  rate_limited: "Too many requests. Wait a few minutes, then try again.",
};
export class AppError extends Error {
  constructor(public code: string) { super(code); }
}
export const isKnown = (e: unknown): e is Error => e instanceof Error && Object.hasOwn(messages, e.message);

/** Known errors get a clear message. Unknown ones are logged and never shown to the visitor. */
export function toMessage(e: unknown) {
  if (isKnown(e)) return messages[e.message];
  console.error("[readroom] unexpected error", e);
  return "Something went wrong on our side, and your change was not saved. Try again.";
}
