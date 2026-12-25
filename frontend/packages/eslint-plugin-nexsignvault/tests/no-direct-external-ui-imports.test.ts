import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noDirectExternalUiImportsRule } from "@/rules/no-direct-external-ui-imports.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed tests for static and dynamic module specifier detection.
 *
 * @remarks
 * These examples cover package subpaths, accepted dependencies, and computed
 * module names that the rule intentionally cannot classify.
 *
 */
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { sourceType: "module", ecmaVersion: "latest" },
  },
});

ruleTester.run("no-direct-external-ui-imports", noDirectExternalUiImportsRule, {
  valid: [
    'import { Button } from "@nex-ui/react";',
    'import { useFloating } from "@floating-ui/react";',
    'import { z } from "zod";',
    "import(componentName);",
    'import("@mui-materialized/core");',
    "import(`@mui/${componentName}`);",
    "export const localValue = 1;",
    "require();",
    "require(...modules);",
  ],
  invalid: [
    {
      code: 'import { Button } from "@radix-ui/react-button";',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'import { Button } from "@radix-ui";',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'const components = import("@mui/material");',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "const components = import(`react-bootstrap`);",
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'const components = require("antd");',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'export { Button } from "@chakra-ui/react";',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'export * from "@mui/material";',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "const components = require(`antd`);",
      errors: [{ messageId: "forbidden" }],
    },
  ],
});
