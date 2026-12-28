import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noInlineStyleOverridesRule } from "@/rules/no-inline-style-overrides.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed tests for inline style and JSX color-literal restrictions.
 *
 * @remarks
 * Cases cover static literals, dynamic expressions, and valid token-based
 * composition so the rule reports only explicit styling overrides.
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

ruleTester.run("no-inline-style-overrides", noInlineStyleOverridesRule, {
  valid: [
    '<div className="panel" />',
    '<svg fill="none" stroke="currentColor" />',
    '<div style={undefined} aria-label="allowed attribute" />'.replace(
      " style={undefined}",
      "",
    ),
    '<Button variant="primary">Save</Button>',
    '<Icon name="file-text" size={18} />',
    '<span styleName="color" />',
  ],
  invalid: [
    {
      code: '<div style={{ color: "#fff" }} />',
      errors: [{ messageId: "inlineStyle" }],
    },
    {
      code: "<div style={panelStyle} />",
      errors: [{ messageId: "inlineStyle" }],
    },
    {
      code: '<span backgroundColor={"rgb(0 0 0)"} />',
      errors: [
        {
          messageId: "hardcodedColor",
          data: { attributeName: "backgroundColor", color: "rgb(0 0 0)" },
        },
      ],
    },
    {
      code: '<svg fill="#abcdef" />',
      errors: [
        {
          messageId: "hardcodedColor",
          data: { attributeName: "fill", color: "#abcdef" },
        },
      ],
    },
    {
      code: '<span color="rebeccapurple" />',
      errors: [
        {
          messageId: "hardcodedColor",
          data: { attributeName: "color", color: "rebeccapurple" },
        },
      ],
    },
    {
      code: '<div style={{ padding: 12 }} title="inline" />',
      errors: [{ messageId: "inlineStyle" }],
    },
  ],
});
