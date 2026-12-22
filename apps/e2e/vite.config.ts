import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      // Runs against the production builds: `node dist/index.mjs` and `vp preview`.
      // Never cached: the result depends on a live Postgres and browser.
      "test:e2e": {
        command: "playwright test",
        cache: false,
        dependsOn: ["server#build", "web#build"],
      },
      "test:e2e:ui": {
        command: "playwright test --ui",
        cache: false,
        dependsOn: ["server#build", "web#build"],
      },
    },
  },
});
