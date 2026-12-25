# Contributing to AI Readroom

There are two ways to help: improve the articles, or improve the code.

## Articles

Articles are written on [the site itself](https://lenodrips-create.github.io/ai-readroom/), not on GitHub. Create an account, choose **Publish**, and submit your article or edit. A moderator reviews it before it goes public. The site's [contributing guide](https://lenodrips-create.github.io/ai-readroom/docs/contributing/) explains sources and style.

The files in `content/articles` only fill a new, empty site. Changing them does not change articles that are already published.

## Bugs and ideas

[Open an issue](https://github.com/lenodrips-create/ai-readroom/issues). For a bug, say what you did, what you expected and what happened. Check first that nobody has reported it.

**Security problems:** do not post the details in a public issue. Open an issue that only asks for a private way to get in touch.

## Code

1. Fork the repository and create a branch from `main`.
2. Start the site with `npm install`, then `npm run dev:local`. You need Node.js 22 or later, and no accounts or keys. The [setup guide](docs/setup.md) has the details.
3. Make your change. Keep it to one topic, and add a test when you change behavior.
4. Run the checks:

   ```bash
   npm run check:secrets && npm run typecheck && npm run lint && npm test
   ```

5. Open a pull request that says what changed and why. Add a screenshot if it changes how the site looks. For anything large, open an issue first so we can agree on the approach.

### Good to know

- **Database changes** go in a new file in `supabase/migrations`. Never edit a migration that is already on `main`, because it has already run on the live database.
- **Everything in `src` is public,** because it runs in the visitor's browser. Never put a secret there.
- **Access rules live in the database.** A new table needs row-level security, and changes to data go through functions that check the user's role.
- **Never commit keys, passwords or `.env` files** other than `.env.example` and `.env.development`.
- **Keep the design plain:** Libre Baskerville headings, Inter for the interface, and no gradients or made-up numbers.

## Licenses

By contributing code, you agree to license it under the [MIT License](LICENSE). By contributing article text, you agree to license it under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
