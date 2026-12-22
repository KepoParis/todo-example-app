import { defineConfig } from "vite-plus";

// Database tasks touch Docker or Postgres, so they must never be replayed from cache,
// and they need DATABASE_URL / POSTGRES_PORT from the shell.
const uncached = (command: string) => ({ command, cache: false });

export default defineConfig({
  test: {
    // GitLab reads the JUnit file into merge requests (see .gitlab-ci.yml).
    reporters: process.env.CI ? ["default", "junit"] : ["default"],
    outputFile: { junit: "test-results/vitest-junit.xml" },
  },
  pack: {
    entry: ["src/index.ts", "src/migrate.ts"],
    deps: { alwaysBundle: ["api"] },
    dts: false,
    exports: false,
  },
  run: {
    tasks: {
      "db:up": uncached("docker compose up -d --wait"),
      "db:down": uncached("docker compose down"),
      "db:generate": uncached("drizzle-kit generate"),
      "db:migrate": uncached("drizzle-kit migrate"),
      "db:studio": uncached("drizzle-kit studio"),
      // Prometheus on :9090 and Grafana on :3001, scraping the server on the host's port 3000.
      "monitoring:up": uncached(
        "docker compose --profile monitoring up -d --wait prometheus grafana",
      ),
      "monitoring:down": uncached("docker compose --profile monitoring rm -sf prometheus grafana"),
      // The build context is the repo root: the image needs the workspace lockfile and packages/api.
      "docker:build": uncached("docker build -f Dockerfile -t todo-example-app-server ../.."),
    },
  },
});
