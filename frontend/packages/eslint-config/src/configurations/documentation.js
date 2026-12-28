import jsdoc from "eslint-plugin-jsdoc";

import { documentationFiles, typeScriptFiles } from "#configuration-scope";

/**
 * Recommended JSDoc rules configured for TSDoc syntax.
 *
 * @remarks
 * NexSignVault adds declaration-level requirements on top of this baseline.
 *
 */
const jsdocRules = Object.fromEntries(
  Object.entries(jsdoc.configs["flat/recommended-tsdoc-error"].rules).filter(
    ([ruleName]) => ruleName !== "jsdoc/no-types",
  ),
);

/**
 * Additional documentation tags supported by NexSignVault source declarations.
 *
 * @remarks
 * The allowlist keeps custom tags explicit and consistent across packages.
 *
 */
const customDocumentationTags = [
  "accessibility",
  "complexity",
  "defaultValue",
  "invariants",
  "postconditions",
  "preconditions",
  "security",
  "sideEffects",
];

/**
 * Documentation rules shared by author-maintained JavaScript and TypeScript.
 *
 * @remarks
 * The root config applies a custom rule for JavaScript declarations. The
 * TypeScript layer also rejects redundant JSDoc types, including `{void}`.
 *
 */
const documentationConfiguration = [
  {
    files: documentationFiles,
    plugins: {
      jsdoc,
    },
    settings: {
      jsdoc: {
        mode: "typescript",
        tagNamePreference: {
          template: "typeParam",
        },
      },
    },
    rules: {
      ...jsdocRules,
      "jsdoc/informative-docs": "error",
      "jsdoc/require-description-complete-sentence": "error",
      "jsdoc/require-returns-check": "off",
      "jsdoc/check-tag-names": [
        "error",
        { definedTags: customDocumentationTags },
      ],
      "jsdoc/require-jsdoc": [
        "error",
        {
          require: {
            ClassDeclaration: true,
            ClassExpression: true,
            FunctionDeclaration: true,
            MethodDefinition: true,
          },
          contexts: [
            "PropertyDefinition",
            "TSEnumDeclaration",
            "TSEnumMember",
            "TSInterfaceDeclaration",
            "TSMethodSignature",
            "TSPropertySignature",
            "TSTypeAliasDeclaration",
            "VariableDeclarator > ArrowFunctionExpression",
            "VariableDeclarator > FunctionExpression",
          ],
          enableFixer: false,
          exemptEmptyConstructors: false,
          exemptEmptyFunctions: false,
        },
      ],
      "jsdoc/require-returns": [
        "error",
        { forceRequireReturn: true, forceReturnsWithAsync: true },
      ],
      "jsdoc/require-returns-description": "error",
      "jsdoc/tag-lines": [
        "error",
        "any",
        {
          startLines: 1,
          tags: {
            ...Object.fromEntries(
              customDocumentationTags.map((tagName) => [
                tagName,
                { lines: "always", count: 1 },
              ]),
            ),
            remarks: { lines: "always", count: 1 },
            param: { lines: "always", count: 1 },
            returns: { lines: "always", count: 1 },
            throws: { lines: "always", count: 1 },
            typeParam: { lines: "always", count: 1 },
          },
        },
      ],
      "jsdoc/require-throws": "error",
      "jsdoc/require-throws-description": "error",
      "jsdoc/require-throws-type": "error",
      "jsdoc/require-template": "error",
      "jsdoc/require-template-description": "error",
      "nexsignvault/documentation-remarks": "error",
    },
  },
  {
    files: typeScriptFiles,
    rules: {
      "jsdoc/no-types": "error",
    },
  },
];

export default documentationConfiguration;
