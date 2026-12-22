// Creates the database named in DATABASE_URL when it does not exist yet.
// Playwright runs this before migrating and starting the server (see playwright.config.ts).
import postgres from "postgres";

const url = new URL(process.env.DATABASE_URL!);
const database = decodeURIComponent(url.pathname.slice(1));

// CREATE DATABASE has to run from another database.
const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";

const sql = postgres(adminUrl.href, { max: 1, onnotice: () => {} });
try {
  const existing = await sql`select 1 from pg_database where datname = ${database}`;
  if (existing.length === 0) {
    await sql`create database ${sql(database)}`;
  }
} finally {
  await sql.end();
}
