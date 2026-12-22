import { PgClient } from "@effect/sql-pg";
import { makeWithDefaults } from "drizzle-orm/effect-postgres";
import { Config, Context, Layer, Redacted } from "effect";
import type { Effect } from "effect";

// DATABASE_URL if set, otherwise the Docker Postgres from docker-compose.yml on POSTGRES_PORT.
// Keep in sync with drizzle.config.ts.
const databaseUrl = Config.Redacted("DATABASE_URL").pipe(
  Config.orElse(() =>
    Config.Port("POSTGRES_PORT").pipe(
      Config.withDefault(5432),
      Config.map((port) => Redacted.make(`postgres://postgres:postgres@localhost:${port}/todo`)),
    ),
  ),
);

const makeDatabase = makeWithDefaults();

export class Database extends Context.Service<Database, Effect.Success<typeof makeDatabase>>()(
  "server/Database",
) {
  static readonly layer = Layer.effect(Database, makeDatabase).pipe(
    Layer.provide(PgClient.layerConfig({ url: databaseUrl })),
  );
}
