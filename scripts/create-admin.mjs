// Creates an administrator account. Asks for the email and password; the password is never shown or saved.
// Usage: node --env-file=.env.production.local scripts/create-admin.mjs <username>
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key, DATABASE_URL } = process.env;
const username = (process.argv[2] ?? "").toLowerCase();
const stop = (m) => { console.error(`\n${m}`); process.exit(1); };
if (!url || !key || !DATABASE_URL || !/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username)) stop("Usage: node --env-file=.env.production.local scripts/create-admin.mjs <username>");
if (!process.stdin.isTTY) stop("Run this in a terminal, so it can ask for the password.");

const ask = (label, hidden) => new Promise((resolve) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl.on("SIGINT", () => stop("Stopped. Nothing was created."));
  rl.question(label, (v) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(v); });
  if (hidden) rl._writeToOutput = () => {};
});

const sql = postgres(DATABASE_URL, { max: 1, prepare: false, fetch_types: false, connect_timeout: 12 });
const query = (fn) => sql.begin(fn);
console.log(`Creating the administrator "${username}" on ${new URL(url).host}`);
if ((await query((t) => t`select 1 from public.profiles where username = ${username}`)).length) stop(`The username ${username} is already taken.`);

const email = (await ask("Your email: ")).trim().toLowerCase();
if (!/^\S+@\S+\.\S+$/.test(email)) stop("That isn't an email address. Nothing was created.");
if ((await query((t) => t`select 1 from auth.users where email = ${email}`)).length) stop("That email already has an account. Nothing was changed.");
const password = await ask("Choose a password (it stays hidden as you type): ", true);
if (password.length < 10 || password.length > 72) stop("Use 10 to 72 characters. Nothing was created.");
if ((await ask("Type it again: ", true)) !== password) stop("Those didn't match. Nothing was created.");

const { error } = await createClient(url, key, { auth: { persistSession: false } }).auth.signUp({ email, password, options: { data: { username } } });
if (error) stop(`Supabase refused: ${error.message}`);
// Whoever runs this holds the database password, so the emailed confirmation link isn't needed.
const done = await query(async (t) => {
  const [u] = await t`update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where email = ${email} returning id`;
  return u ? t`update public.profiles set role = 'admin' where id = ${u.id} and username = ${username} returning username` : [];
});
await sql.end();
if (!done.length) stop("The account was created but could not be made an administrator.");
console.log(`Done. Sign in at /admin with the username ${username}. You can ignore the confirmation email.`);
process.exit(0);
