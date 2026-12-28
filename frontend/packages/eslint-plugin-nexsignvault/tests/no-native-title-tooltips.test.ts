import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noNativeTitleTooltipsRule } from "@/rules/no-native-title-tooltips.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed tests for interactive title attributes and semantic headings.
 *
 * @remarks
 * JSX parsing ensures the rule distinguishes browser tooltips from dialog and
 * content titles that carry application meaning.
 *
 */
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      sourceType: "module",
      ecmaVersion: "latest",
      ecmaFeatures: { jsx: true },
    },
  },
});

ruleTester.run("no-native-title-tooltips", noNativeTitleTooltipsRule, {
  valid: [
    '<button aria-label="Search" />',
    '<Dialog title="Envelope details" />',
    '<EmptyState title="No results" />',
  ],
  invalid: [
    {
      code: '<button title="Search" />',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "<IconButton title={label} aria-label={label} />",
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'import { IconButton as SearchAction } from "@nex-ui/react"; <SearchAction title="Search" />;',
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: 'import * as Nex from "@nex-ui/react"; <Nex.IconButton title="Search" />;',
      errors: [{ messageId: "forbidden" }],
    },
  ],
});
