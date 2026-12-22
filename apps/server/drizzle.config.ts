import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Shell environment variables win over .env.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

// Same resolution as src/db/Database.ts.
const port = process.env.POSTGRES_PORT ?? "5432";
const url = process.env.DATABASE_URL ?? `postgres://postgres:postgres@localhost:${port}/todo`;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
});
