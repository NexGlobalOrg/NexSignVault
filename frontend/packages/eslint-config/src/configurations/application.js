import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import importX, { createNodeResolver } from "eslint-plugin-import-x";
import promise from "eslint-plugin-promise";
import reactHooks from "eslint-plugin-react-hooks";
import regexp from "eslint-plugin-regexp";
import security from "eslint-plugin-security";
import sonarjs from "eslint-plugin-sonarjs";
import unicorn from "eslint-plugin-unicorn";
import globals from "globals";

import nexsignvault from "@nexsignvault/eslint-plugin-nexsignvault";

import {
  handwrittenFiles,
  sourceFiles,
  webSourceFiles,
  workspaceRoot,
} from "#configuration-scope";

/**
 * Core application rules for imports, runtime safety, and maintainability.
 *
 * @remarks
 * This layer applies uniformly to maintained workspace source without
 * including framework-specific rules.
 *
 */
const applicationConfiguration = [
  {
    files: handwrittenFiles,
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      "import-x": importX,
      promise,
      "react-hooks": reactHooks,
      regexp,
      security,
      sonarjs,
      unicorn,
      nexsignvault,
    },
    settings: {
      "import-x/internal-regex": "^@/",
      "import-x/resolver-next": [
        createTypeScriptImportResolver({
          noWarnOnMultipleProjects: true,
          project: [
            `${workspaceRoot}/tsconfig.json`,
            `${workspaceRoot}/packages/contracts/tsconfig.json`,
            `${workspaceRoot}/packages/*/tsconfig.json`,
          ],
        }),
        createNodeResolver(),
      ],
    },
    rules: {
      curly: ["error", "all"],
      "no-nested-ternary": "error",
      "no-constant-binary-expression": "error",
      "import-x/no-duplicates": "error",
      "import-x/no-unresolved": "error",
      "import-x/order": [
        "error",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            "parent",
            "sibling",
            "index",
            "type",
            "unknown",
          ],
          "newlines-between": "always",
          alphabetize: {
            order: "asc",
            caseInsensitive: true,
          },
          pathGroups: [
            {
              pattern: "@nexsignvault/**",
              group: "external",
              position: "after",
            },
            {
              pattern: "@/**",
              group: "internal",
            },
          ],
          pathGroupsExcludedImportTypes: ["builtin"],
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["./*", "../*", "."],
              message:
                "Use the package-local @/ alias or a public package export.",
            },
            {
              group: ["@nexsignvault/*/src/**", "@nexsignvault/*/dist/**"],
              message:
                "Import only public workspace package exports, not private files.",
            },
            {
              group: [
                "@nex-ui/react/src/**",
                "@nex-ui/react/dist/**",
                "@nex-ui/react/**/src/**",
                "@nex-ui/react/**/dist/**",
              ],
              message:
                "Use only explicitly exported @nex-ui/react package paths.",
            },
            {
              group: ["lucide-react", "@nexsignvault/design-system"],
              message:
                "Use the independent @nex-ui/react package for generic UI and icons.",
            },
          ],
        },
      ],
      "nexsignvault/no-relative-imports": "error",
      "nexsignvault/no-cross-feature-private-imports": "error",
      "nexsignvault/no-unauthorized-native-controls": "error",
      "nexsignvault/no-browser-native-validation": "error",
      "nexsignvault/no-direct-external-ui-imports": "error",
      "nexsignvault/no-native-title-tooltips": "error",
      "promise/catch-or-return": "error",
      "promise/no-nesting": "error",
      "promise/no-return-wrap": "error",
      "regexp/no-dupe-characters-character-class": "error",
      "regexp/no-unused-capturing-group": "error",
      "security/detect-eval-with-expression": "error",
      "security/detect-non-literal-fs-filename": "error",
      "security/detect-non-literal-regexp": "error",
      "security/detect-unsafe-regex": "error",
      "sonarjs/cognitive-complexity": ["error", 10],
      "sonarjs/no-duplicate-string": ["error", { threshold: 2 }],
      "unicorn/catch-error-name": "error",
      "unicorn/error-message": "error",
      "unicorn/no-array-for-each": "error",
      "unicorn/no-await-expression-member": "error",
      "unicorn/no-empty-file": "error",
      "unicorn/no-lonely-if": "error",
      "unicorn/prefer-includes": "error",
      "unicorn/prefer-string-replace-all": "error",
      "unicorn/throw-new-error": "error",
    },
  },
  {
    files: sourceFiles,
    ignores: ["**/*.test.ts", "**/*.test.tsx", "**/tests/**"],
    plugins: {
      nexsignvault,
    },
    rules: {
      "nexsignvault/no-timezone-bypass": "error",
      "nexsignvault/no-timezone-offset-identifier": "error",
    },
  },
  {
    files: [webSourceFiles],
    ignores: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    plugins: {
      nexsignvault,
    },
    rules: {
      "nexsignvault/no-inline-style-overrides": "error",
      "nexsignvault/no-simulated-async-delay": "error",
      "nexsignvault/no-unsupported-component-variants": "error",
    },
  },
];

export default applicationConfiguration;
