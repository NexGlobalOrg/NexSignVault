import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, expect, it } from "vitest";

import plugin, { rules } from "@/index.js";
import { noUnauthorizedTestFrameworksRule } from "@/rules/no-unauthorized-test-frameworks.js";

/**
 * Stable ESLint rule identifier used by RuleTester and plugin exports.
 *
 * @remarks
 * Keeping test references aligned catches accidental public-rule renames.
 *
 */
const RULE_NAME = "no-unauthorized-test-frameworks";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed cases for accepted unit tools and rejected browser frameworks.
 *
 * @remarks
 * Static imports, re-exports, dynamic imports, and CommonJS calls are covered.
 *
 */
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { sourceType: "module", ecmaVersion: "latest" },
  },
});

ruleTester.run(RULE_NAME, noUnauthorizedTestFrameworksRule, {
  valid: [
    'import { describe, it } from "vitest";',
    'import { render } from "@testing-library/react";',
    'import { Button } from "@nex-ui/react";',
    "import(frameworkName);",
    'export { describe } from "vitest";',
    "export const localValue = 1;",
    "const runner = require();",
    "const runner = require(...modules);",
    "const runner = import(`playwright/${engine}`);",
    "const runner = import(1);",
    'load("@playwright/test");',
  ],
  invalid: [
    {
      code: 'import { test } from "@playwright/test";',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'export { chromium } from "playwright";',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'export * from "@cypress/playwright";',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'const runner = import("cypress");',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "const browser = require(`puppeteer`);",
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'const runner = require("@playwright/test/subpath");',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "const runner = import(`cypress`);",
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'import { Builder } from "selenium-webdriver";',
      errors: [{ messageId: "forbidden" }],
    },
  ],
});

describe("ESLint plugin public entry point", () => {
  it("exports the registered rule set under the stable plugin identity", () => {
    expect(plugin.meta.name).toBe("@nexsignvault/eslint-plugin-nexsignvault");
    expect(rules).toBe(plugin.rules);
    expect(Object.keys(rules)).toEqual(
      expect.arrayContaining([
        "documentation-remarks",
        RULE_NAME,
        "semantic-conditions",
      ]),
    );
    expect(Object.values(rules).every((rule) => rule.meta.type)).toBe(true);
  });
});
