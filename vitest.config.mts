import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Default environment for DOM/component tests (jsx/tsx).
    environment: "jsdom",
    // Cover src and root-level unit tests. The previous glob only matched
    // src/** (matching nothing), so 'npm test' never found test files.
    // Note: e2e/ is intentionally excluded here — it holds Playwright specs
    // (npm run test:e2e), and running them under vitest fails with
    // "Playwright Test did not expect test.describe() to be called here."
    // Per-file environments are expressed with `// @vitest-environment node`
    // docblocks; vitest 5 has no environmentMatchGlobs config key.
    include: [
      "src/**/*.{test,spec}.{ts,tsx}",
      "__tests__/**/*.{test,spec}.{ts,tsx}",
    ],
    css: true,
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["**/node_modules/**", "**/.next/**", "src/**/*.d.ts"],
    },
  },
  resolve: {
    alias: {
      // Mirror tsconfig "paths": { "@/*": ["./src/*"] }.
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
