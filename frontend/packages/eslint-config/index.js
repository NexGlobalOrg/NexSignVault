import js from "@eslint/js";
import prettier from "eslint-config-prettier";

import nexsignvault from "@nexsignvault/eslint-plugin-nexsignvault";

import applicationConfiguration from "#configurations/application";
import documentationConfiguration from "#configurations/documentation";
import reactConfiguration from "#configurations/react";
import typeScriptConfiguration from "#configurations/typescript";

/**
 * Canonical ESLint Flat Config composed from focused repository policies.
 *
 * @remarks
 * Shared layers are ordered so language defaults precede NexSignVault-specific
 * rules, and Prettier compatibility is applied last.
 *
 */
const nexSignVaultConfiguration = [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/coverage/**",
      "**/*.generated.{ts,tsx,js}",
      "public/mockServiceWorker.js",
    ],
  },
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },
  js.configs.recommended,
  ...typeScriptConfiguration,
  ...applicationConfiguration,
  ...documentationConfiguration,
  ...reactConfiguration,
  {
    plugins: {
      nexsignvault,
    },
    rules: {
      "nexsignvault/no-non-documentation-comments": "error",
      "nexsignvault/no-redundant-jsdoc-types": "error",
      "nexsignvault/no-unauthorized-test-frameworks": "error",
    },
  },
  prettier,
];

export default nexSignVaultConfiguration;
