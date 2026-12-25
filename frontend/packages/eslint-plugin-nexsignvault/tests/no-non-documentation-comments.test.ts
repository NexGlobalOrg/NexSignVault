import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noNonDocumentationCommentsRule } from "@/rules/no-non-documentation-comments.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * RuleTester configured for JavaScript and TypeScript comment tokens.
 *
 * @remarks
 * String and template contents are included to verify they are not treated as
 * source comments.
 *
 */
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      sourceType: "module",
      ecmaVersion: "latest",
    },
  },
});

ruleTester.run(
  "no-non-documentation-comments",
  noNonDocumentationCommentsRule,
  {
    valid: [
      "/** Describes the value. */\nconst value = 1;",
      'const value = "/* ordinary text */";',
      "const value = `// template text`;",
    ],
    invalid: [
      {
        code: "// Explains the value.\nconst value = 1;",
        errors: [{ messageId: "documentationOnly" }],
      },
      {
        code: "/* Explains the value. */\nconst value = 1;",
        errors: [{ messageId: "documentationOnly" }],
      },
    ],
  },
);
