import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@nexsignvault/contracts/envelope-constraints": fileURLToPath(
        new URL("./src/envelopes/envelope-constraints.ts", import.meta.url),
      ),
      "@nexsignvault/contracts/envelope-list-constraints": fileURLToPath(
        new URL(
          "./src/envelopes/envelope-list-constraints.ts",
          import.meta.url,
        ),
      ),
      "@nexsignvault/contracts/envelope-statuses": fileURLToPath(
        new URL("./src/envelopes/envelope-statuses.ts", import.meta.url),
      ),
      "@nexsignvault/contracts/errors": fileURLToPath(
        new URL("./src/generated/error-codes.generated.ts", import.meta.url),
      ),
      "@nexsignvault/contracts/global-search-constraints": fileURLToPath(
        new URL("./src/search/global-search-constraints.ts", import.meta.url),
      ),
      "@nexsignvault/contracts/workspace-constraints": fileURLToPath(
        new URL("./src/workspace/workspace-constraints.ts", import.meta.url),
      ),
    },
  },
  test: {
    maxWorkers: "50%",
    include: ["tests/**/*.test.{mjs,ts}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "scripts/**/*.mjs"],
      thresholds: {
        statements: 90,
        lines: 90,
        functions: 90,
        branches: 85,
      },
    },
  },
});
