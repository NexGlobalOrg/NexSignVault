import { fileURLToPath } from "node:url";

import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { semanticConditionsRule } from "@/rules/semantic-conditions.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Virtual filename used to enable typed rule tests with the TypeScript parser.
 *
 * @remarks
 *
 * It is included in the parser's default-project allowlist below.
 *
 */
const semanticTsFilename = "semantic-case.ts";
/**
 * Virtual filename used to enable typed JSX rule tests.
 *
 * @remarks
 *
 * It is included in the parser's default-project allowlist below.
 *
 */
const semanticTsxFilename = "semantic-case.tsx";

/**
 * RuleTester configured to supply TypeScript services and JSX parsing.
 *
 * @remarks
 *
 * Both virtual test filenames are allowed in the default project so the rule
 * can inspect expression types.
 *
 */
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: {
        allowDefaultProject: [semanticTsFilename, semanticTsxFilename],
      },
      tsconfigRootDir: fileURLToPath(new URL("..", import.meta.url)),
      sourceType: "module",
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
});

ruleTester.run("semantic-conditions", semanticConditionsRule, {
  valid: [
    {
      code: "const isReady: boolean = true; if (isReady) {}",
      filename: semanticTsFilename,
    },
    {
      code: "const isReady: boolean = true; if (!isReady) {}",
      filename: semanticTsFilename,
    },
    {
      code: "function useValue(value: string | null) { if (value === null) return; value.length; }",
      filename: semanticTsFilename,
    },
    {
      code: "function useValue(value: string | null) { if (null !== value) value.length; }",
      filename: semanticTsFilename,
    },
    {
      code: "const isReady: boolean = true; const view = <div>{isReady && <span />}</div>;",
      filename: semanticTsxFilename,
    },
    {
      code: "const itemCount: number = 1; if (itemCount) {}",
      filename: semanticTsFilename,
    },
    {
      code: "const itemCount: number = 1; if (!itemCount) {}",
      filename: semanticTsFilename,
    },
  ],
  invalid: [
    {
      code: "if (true) {}",
      filename: semanticTsFilename,
      errors: [{ messageId: "semanticCondition" }],
    },
    {
      code: "const isReady: boolean = true; if (isReady && isReady) {}",
      filename: semanticTsFilename,
      errors: [{ messageId: "semanticCondition" }],
    },
  ],
});
