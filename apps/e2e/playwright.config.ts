import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const CI = Boolean(process.env.CI);

// Same Postgres as `vp run dev` (apps/server/.env may move it off 5432), but its own
// database: every test wipes the todos, and dev data must survive that.
if (existsSync("../server/.env")) {
  process.loadEnvFile("../server/.env");
}
const databaseUrl =
  process.env.E2E_DATABASE_URL ??
  `postgres://postgres:postgres@localhost:${process.env.POSTGRES_PORT ?? "5432"}/todo_e2e`;

// Not 3000/5173: the tests can run while `vp run dev` is up.
const serverPort = Number(process.env.E2E_SERVER_PORT ?? 3210);
const webPort = Number(process.env.E2E_WEB_PORT ?? 4210);
const baseURL = `http://localhost:${webPort}`;

export default defineConfig({
  testDir: "./tests",
  // Tests share one database and reset it in beforeEach, so they run one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  // GitLab reads the JUnit file (artifacts:reports:junit in .gitlab-ci.yml) into merge requests.
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ...(CI ? [["junit", { outputFile: "test-results/junit.xml" }] as const] : []),
  ],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Create the database if needed, apply migrations, then serve the API.
      command:
        "node scripts/prepare-db.ts && node ../server/dist/migrate.mjs && node ../server/dist/index.mjs",
      env: { DATABASE_URL: databaseUrl, PORT: String(serverPort) },
      url: `http://localhost:${serverPort}/api/todos`,
      reuseExistingServer: !CI,
      timeout: 60_000,
    },
    {
      // The production build, proxying /api to the server above (see apps/web/vite.config.ts).
      command: `vp preview --port ${webPort} --strictPort`,
      cwd: "../web",
      env: { API_PROXY_TARGET: `http://localhost:${serverPort}` },
      url: baseURL,
      reuseExistingServer: !CI,
      timeout: 60_000,
    },
  ],
});
