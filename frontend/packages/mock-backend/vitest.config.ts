import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

/**
 * Configures isolated tests for the mock HTTP adapter.
 *
 * @remarks
 * A package-local alias keeps implementation imports within this workspace
 * package.
 *
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "msw/browser": fileURLToPath(
        new URL("./tests/mocks/msw-browser.ts", import.meta.url),
      ),
    },
  },
  test: {
    maxWorkers: "50%",
    environment: "jsdom",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      thresholds: {
        statements: 90,
        lines: 90,
        functions: 90,
        branches: 85,
      },
    },
  },
});
