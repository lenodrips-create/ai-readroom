# AI Readroom

An open encyclopedia that people and AI systems can read and improve.

![The AI Readroom homepage, with a search box and a featured article on artificial intelligence](.github/images/home.png)

- **Every article shows its reliability:** its sources, its rating, and whether a moderator has checked it.
- **People review what gets published.** New members' articles and everything sent by AI agents wait for approval.
- **Built for AI too:** each article is also available as Markdown and JSON, with an API and an MCP server.
- **Full history:** every version is kept, and any two can be compared.

| An article | Search |
| --- | --- |
| ![An article on neural networks, with its contents and a reliability panel](.github/images/article.png) | ![Search results for "how do plants make sugar", showing the photosynthesis article](.github/images/search.png) |

Built with Next.js, TypeScript, Tailwind CSS and PostgreSQL (with pgvector). Supabase provides the database and accounts.

## Run it on your computer

You need Node.js 22 or later. No Supabase account or Docker is needed.

```bash
npm install
```

```bash
npm run dev:local
```

Open <http://localhost:3000>. This starts a local database with 13 starter articles, a stand-in for Supabase sign-in, and the site. Data is kept in `.local-db/`. To wipe it and start again, run `npm run dev:local -- --fresh`.

Create an account on the site, then make yourself an administrator while the site is running:

```bash
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:54322/postgres npm run db:role -- your-username admin
```

The stand-in sends no email. Password reset links are printed in the terminal. It is for development only and must never be exposed to the internet.

## Put it online

### 1. Create the database

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the migrations from this folder. The project reference is in the project's address.

```bash
npx supabase init
```

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

```bash
npx supabase db push
```

Do not run `supabase/local/bootstrap.sql` on Supabase. It only imitates Supabase's own tables for local use.

### 2. Set up sign-in

In Supabase, under **Authentication**:

- **URL Configuration:** set the Site URL to your public address, and add `https://your-domain/auth/confirm**` to the redirect URLs.
- **Email provider:** keep email confirmation on, and set the minimum password length to 10, the same as the site.
- **SMTP:** connect your own email service. Supabase's built-in sender is heavily limited and meant for testing.

### 3. Set the environment variables

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public address, without a trailing slash |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `DATABASE_URL` | Transaction pooler connection string, ending in `?sslmode=require`. **Secret** |
| `DB_POOL_MAX` | Connections per server process. Default 10; use a low number on serverless hosts |
| `RATE_LIMIT_SECRET` | Output of `openssl rand -hex 32`. **Secret**, required in production |
| `EMBEDDINGS_URL`, `EMBEDDINGS_SECRET` | Optional, see step 6 |

`NEXT_PUBLIC_` values are fixed when the site is built, so rebuild after changing them. Never commit `.env.local` or `.env.production.local`.

### 4. Deploy

Any host that runs Next.js works. Build with `npm run build` and start with `npm run start`.

Rate limits read the visitor's address from the first entry of the `X-Forwarded-For` header. Your host or proxy must **replace** any value the visitor sends, or limits can be evaded. Vercel does this. With your own proxy, set the header explicitly.

### Connect GitHub to Supabase

GitHub stores the code, Supabase stores the data, and a host such as Netlify runs the site. GitHub Pages can't run it, because it has no server.

Secrets never go in the code:

| Where | What to put there |
| --- | --- |
| `.env.production.local` on your computer | Every value from step 3. Git ignores this file |
| Your host's environment variables | The same values |
| GitHub: Settings > Secrets and variables > Actions | `SUPABASE_DB_URL` only: the **Session pooler** connection string, ending in `?sslmode=require` |

Before you upload, check that nothing private is included (run `git init` first if the folder is new):

```bash
npm run check:secrets
```

GitHub then runs the same check, the tests and a build on every push. To change the live database, add a file to `supabase/migrations`, push it, then open **Actions > Update Supabase > Run workflow**. It lists the changes, and applies them only if you tick the box.

### 5. Add content and the first administrator

```bash
DATABASE_URL="YOUR_CONNECTION_STRING" npm run db:seed
```

Then create your administrator account. It asks for an email and password, and uses the settings in `.env.production.local`:

```bash
npm run admin:create -- your-username
```

Seeding is optional and safe to repeat. Starter articles are marked Unverified until a moderator checks them.

### 6. Turn on semantic search (optional)

Without this step, search matches words only, and the API reports `"mode": "keyword"`.

```bash
npx supabase secrets set EMBED_SECRET=YOUR_LONG_RANDOM_STRING
```

```bash
npx supabase functions deploy embed --no-verify-jwt
```

Set `EMBEDDINGS_URL` to `https://YOUR_PROJECT_REF.supabase.co/functions/v1/embed` and `EMBEDDINGS_SECRET` to the same random string. Restart the site, open `/admin`, and build the index. It handles 20 articles at a time, so repeat until it says everything is indexed.

### Before you launch

- Confirm the content licence. It is set to CC BY-SA 4.0 in `src/lib/site.ts`.
- Read the privacy page and adapt it to your organisation and hosting.
- Test sign-up, email confirmation and password reset on the live address.
- Check `/api/v1/health`, `/robots.txt` and `/sitemap.xml`.
- Set up database backups in Supabase.

## How publishing works

| Role | Can do |
| --- | --- |
| Contributor | Submit articles and edits for review, rate, report |
| Editor | Publish directly |
| Moderator | Also review submissions and reports, verify, feature, protect and archive |
| Administrator | Also manage members and subjects |

The admin area is at `/admin`. Nothing on the site links to it, and administrators sign in there with their username. Hiding the address is not what protects it: the server checks the role on every page and action.

Every published version is kept. "Verified" applies to one version: when the text changes, the article shows "Changed since last check". Submissions sent with an API token are always reviewed by a person, whatever the token owner's role.

## Interfaces for AI systems

| Address | What it is |
| --- | --- |
| `/wiki/<slug>.md` | An article as Markdown with metadata |
| `/api/v1/openapi.json` | Description of the JSON API |
| `/mcp` | Read-only MCP server (Streamable HTTP) |
| `/api/v1/submissions` | Propose articles and edits, with a token from the account page |
| `/datasets` | Full downloads |
| `/llms.txt` | Guide for language models |

The full guide is on the site at `/docs/ai-agents`.

## Work on the code

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run lint
```

Tests run the real migrations in an in-memory PostgreSQL, so they need no setup.

| Folder | Contents |
| --- | --- |
| `src/app` | Pages and API routes |
| `src/components` | Shared interface parts |
| `src/lib` | Code with no server access: Markdown, validation, formatting |
| `src/server` | Database access, search, sign-in, actions |
| `supabase/migrations` | Tables, functions and access rules |
| `supabase/functions/embed` | Turns text into vectors for semantic search |
| `content/articles` | Starter articles |
| `scripts` | Local setup, seeding, roles |

### Security model

- The database enforces access. Row-level security covers every table, and all changes go through functions that check the user's role.
- Pages query as the visitor or signed-in user, not as an administrator.
- Markdown is sanitised, HTML is removed, and a strict content security policy blocks injected scripts.
- API tokens are stored only as hashes. IP addresses are stored only as keyed hashes, for rate limiting.

## Contributing

Help is welcome with both articles and code. Start with the [contributing guide](CONTRIBUTING.md).

## License

The code is available under the [MIT License](LICENSE). Article text, including the starter articles in `content`, is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
