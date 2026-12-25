// Gives an account a role. Needed once, to create the first administrator.
// Usage: DATABASE_URL=... node scripts/set-role.mjs <username> <contributor|editor|moderator|admin>
import postgres from "postgres";

const [username, role] = process.argv.slice(2);
if (!process.env.DATABASE_URL || !username || !["contributor", "editor", "moderator", "admin"].includes(role)) {
  console.error("Usage: DATABASE_URL=... node scripts/set-role.mjs <username> <contributor|editor|moderator|admin>"); process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, fetch_types: false });
const rows = await sql.begin((tx) => tx`update public.profiles set role = ${role} where username = ${username.toLowerCase()} returning username`);
console.log(rows.length ? `${username} is now ${role}.` : `No account has the username ${username}.`);
await sql.end();
process.exit(rows.length ? 0 : 1);
