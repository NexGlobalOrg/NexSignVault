import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noRelativeImportsRule } from "@/rules/no-relative-imports.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * RuleTester configured with the parser options used by these module tests.
 *
 * @remarks
 *
 * The test suite supplies representative static, dynamic, type-only, and
 * CommonJS import forms to the rule.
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

ruleTester.run("no-relative-imports", noRelativeImportsRule, {
  valid: [
    'import { value } from "@/value.js";',
    'import value from "./value.js";',
    'export { value } from "@nexsignvault/contracts";',
    'export { value } from "../value.js";',
    'import("@/lazy.js");',
    'type Value = import("@nexsignvault/contracts").Value;',
    'require("@nexsignvault/contracts");',
    "import(moduleName);",
    "import(1);",
    'require("package", "extra");',
    "require();",
    "require(...modules);",
    "load('./not-a-require.js');",
  ],
  invalid: [
    {
      code: 'import("../lazy.js");',
      errors: [{ messageId: "relativeImport" }],
    },
    {
      code: 'type Value = import("./value.js").Value;',
      errors: [{ messageId: "relativeImport" }],
    },
    {
      code: 'require("./value.js");',
      errors: [{ messageId: "relativeImport" }],
    },
  ],
});
