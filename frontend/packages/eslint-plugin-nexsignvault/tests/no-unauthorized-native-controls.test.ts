import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noUnauthorizedNativeControlsRule } from "@/rules/no-unauthorized-native-controls.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed harness for native-control ownership test cases.
 *
 * @remarks
 * JSX parsing and module syntax are enabled to cover intrinsic elements and
 * imported React element factories.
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

ruleTester.run(
  "no-unauthorized-native-controls",
  noUnauthorizedNativeControlsRule,
  {
    valid: [
      '<Button aria-label="Close" />',
      'const copy = "<button>";',
      "function FormField() { return <TextInput name='email' />; }",
      'import * as React from "react"; React.createElement("div");',
      'import * as React from "react"; React["createElement"]("button");',
      'import { createElement as makeElement } from "other"; makeElement("button");',
      'import React from "react"; React.createElement();',
      'import React from "react"; React.createElement(dynamicTag);',
      'import React from "react"; const { control } = { control: "button" }; React.createElement(control);',
      'import React from "react"; const name = "section"; React.createElement(name);',
      "function Page() { return <UI.Button />; }",
    ],
    invalid: [
      {
        code: "function Page() { return <button />; }",
        errors: [{ messageId: "unauthorized" }],
      },
      {
        code: "const NativeButton = 'button'; function Page() { return <NativeButton />; }",
        errors: [{ messageId: "unauthorized" }],
      },
      {
        code: 'import { createElement as makeElement } from "react"; makeElement("select");',
        errors: [{ messageId: "unauthorized" }],
      },
      {
        code: 'import React from "react"; React.createElement("textarea");',
        errors: [{ messageId: "unauthorized" }],
      },
      {
        code: 'import * as React from "react"; React.createElement("dialog");',
        errors: [{ messageId: "unauthorized" }],
      },
      {
        code: 'import React from "react"; const control = "button"; React.createElement(control);',
        errors: [{ messageId: "unauthorized" }],
      },
      {
        code: "function Page() { return <input type='email' />; }",
        errors: [{ messageId: "unauthorized" }],
      },
    ],
  },
);
