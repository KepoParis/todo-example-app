import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig, lazyPlugins } from "vite-plus";

// https://vite.dev/config/
export default defineConfig({
  plugins: lazyPlugins(() => [vue(), tailwindcss()]),
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // `vp preview` reuses this proxy. The e2e tests point it at their own server.
  server: {
    proxy: {
      "/api": process.env.API_PROXY_TARGET ?? "http://localhost:3000",
    },
  },
  test: {
    environment: "happy-dom",
    // src/api.ts builds request URLs from window.location.origin.
    environmentOptions: { happyDOM: { url: "http://localhost:5173" } },
    include: ["tests/**/*.test.ts"],
    unstubGlobals: true,
    // GitLab reads the JUnit file into merge requests (see .gitlab-ci.yml).
    reporters: process.env.CI ? ["default", "junit"] : ["default"],
    outputFile: { junit: "test-results/vitest-junit.xml" },
  },
  run: {
    tasks: {
      // The build context is the repo root: the image needs the workspace lockfile and packages/api.
      "docker:build": {
        command: "docker build -f Dockerfile -t todo-example-app-web ../..",
        cache: false,
      },
    },
  },
});
