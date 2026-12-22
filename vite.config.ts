import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: [
      // drizzle-kit owns these files; reformatting would churn on every generate.
      "apps/server/drizzle/**",
      // Go templates, not YAML: the formatter cannot parse them.
      "helm/templates/**",
    ],
  },
  lint: {
    extends: [cloudflare],
    env: cloudflare.env,
    ignorePatterns: cloudflare.ignorePatterns,
    options: { typeCheck: true },
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "no-console": ["error", { allow: ["error"] }],
      "typescript/no-non-null-assertion": "off",
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    overrides: [
      {
        // Vue <script setup> compiler macros: compiled away, never imported.
        files: ["**/*.vue"],
        globals: {
          defineProps: "readonly",
          defineEmits: "readonly",
          defineModel: "readonly",
          defineExpose: "readonly",
          defineSlots: "readonly",
          defineOptions: "readonly",
          withDefaults: "readonly",
        },
      },
    ],
  },
  run: {
    cache: true,
  },
});
