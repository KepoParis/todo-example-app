import { NodeRuntime } from "@effect/platform-node";
import { migrate } from "drizzle-orm/effect-postgres/migrator";
import { Config, Effect } from "effect";
import { fileURLToPath } from "node:url";
import { Database } from "./db/Database.ts";

// Applies the migrations in ../drizzle (relative to src/ and dist/ alike), the same ones
// `drizzle-kit migrate` applies. It needs only runtime dependencies, so the production
// image can run it as `node dist/migrate.mjs`.
const migrationsFolder = Config.String("MIGRATIONS_FOLDER").pipe(
  Config.withDefault(fileURLToPath(new URL("../drizzle", import.meta.url))),
);

const program = Effect.gen(function* () {
  const folder = yield* migrationsFolder;
  const db = yield* Database;
  yield* migrate(db, { migrationsFolder: folder });
  yield* Effect.log(`Migrations from ${folder} applied`);
}).pipe(Effect.provide(Database.layer));

NodeRuntime.runMain(program);
