# Setup for developers

How to run, host and work on the AI Readroom code. For what the project is, see the [README](../README.md).

Built with Next.js, TypeScript, Tailwind CSS and PostgreSQL. The site is a set of static files. In the browser, it reads and changes data through Supabase, which provides the database and accounts.

## Run it on your computer

You need Node.js 22 or later. No Supabase account or Docker is needed.

```bash
npm install
```

```bash
npm run dev:local
```

Open <http://localhost:3000>. This starts a local database with 13 starter articles, a stand-in for Supabase, and the site. Data is kept in `.local-db/`. To wipe it and start again, run `npm run dev:local -- --fresh`.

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

- **URL Configuration:** set the Site URL to the site's public address, such as `https://YOUR_NAME.github.io/ai-readroom/`. Add the same address followed by `**` to the redirect URLs.
- **Email provider:** keep email confirmation on, and set the minimum password length to 10, the same as the site.
- **SMTP:** connect your own email service. Supabase's built-in sender is heavily limited and meant for testing.

### 3. Add content and the first administrator

Copy `.env.example` to `.env.production.local`, fill it in, then add the starter articles. This is optional and safe to repeat:

```bash
node --env-file=.env.production.local scripts/seed.mjs
```

Create your administrator account. It asks for an email and password:

```bash
npm run admin:create -- your-username
```

### 4. Publish to GitHub Pages

In the GitHub repository:

1. Under **Settings > Pages**, set the source to **GitHub Actions**.
2. Under **Settings > Secrets and variables > Actions > Variables**, add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
3. Push to `main`, or open **Actions > Publish site > Run workflow**.

The site is built again on every push and every six hours. New articles appear on the site at once. The rebuild gives search engines and AI their own copy, and updates the downloads. GitHub pauses the schedule after 60 days without a push; it can be turned back on under **Actions**.

To try the finished site on your computer:

```bash
npm run build
```

```bash
npm run preview
```

### Where keys go

| Value | Where | Secret? |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | GitHub Actions **variables**, and `.env.production.local` | No. Browsers need them, so visitors can see them |
| `DATABASE_URL` | `.env.production.local` only | **Yes** |
| `SUPABASE_DB_URL` | GitHub Actions **secret**, only for the workflow below | **Yes** |

The build stops if it is given a Supabase secret key by mistake. Before you upload code, check that nothing private is included:

```bash
npm run check:secrets
```

### Change the live database

Add a file to `supabase/migrations` and push it. Then open **Actions > Update Supabase > Run workflow**. It lists the changes, and applies them only if you tick the box. It needs the `SUPABASE_DB_URL` secret: the **Session pooler** connection string, ending in `?sslmode=require`.

### Before you launch

- Confirm the content licence. It is set to CC BY-SA 4.0 in `src/lib/site.ts`.
- Read the privacy page and adapt it to your organisation.
- Test sign-up, email confirmation and password reset on the live address.
- Set up database backups. Supabase's free plan has none.

The admin area is at `/admin`. Nothing on the site links to it, and administrators sign in there with their email. Hiding the address is not what protects it: the database checks the role on every read and change.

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
| `src/app` | Addresses, titles, and files such as `llms.txt` and the downloads |
| `src/views` | What each page shows. Runs in the browser, and during the build for pages that search engines read |
| `src/components` | Shared interface parts |
| `src/data` | Reading from Supabase, and who is signed in |
| `src/actions` | Changes: saving, reviewing, rating, accounts |
| `src/lib` | Markdown, validation, formatting |
| `supabase/migrations` | Tables, functions and access rules |
| `content/articles` | Starter articles |
| `scripts` | Local setup, build, seeding, roles |

### Security model

- The database enforces access. Row-level security covers every table, and all changes go through functions that check the user's role and limit how often each member can write.
- The site's own checks only decide what to show. Anyone can read or change code that runs in their browser, so nothing relies on it.
- Markdown is sanitised, HTML is removed, and each page carries a content security policy that blocks injected scripts.
