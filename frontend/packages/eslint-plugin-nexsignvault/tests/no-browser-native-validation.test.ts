import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noBrowserNativeValidationRule } from "@/rules/no-browser-native-validation.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed harness for the browser-validation rule cases.
 *
 * @remarks
 * JSX parsing is enabled so the tests exercise form attributes and native APIs
 * through the same AST shapes used by the frontend lint configuration.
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

ruleTester.run("no-browser-native-validation", noBrowserNativeValidationRule, {
  valid: [
    "<form noValidate />",
    "<form noValidate={true} />",
    "<form action='/save' noValidate />",
    "<form {...formProps} noValidate />",
    "<div noValidate />",
    'window["location"].reload();',
    "window[methodName]();",
    "window[1]();",
    "controller.prompt();",
    "notifyUser('Saved');",
  ],
  invalid: [
    {
      code: "<form />",
      errors: [{ messageId: "missingNoValidate" }],
    },
    {
      code: "<form noValidate={false} />",
      errors: [{ messageId: "missingNoValidate" }],
    },
    {
      code: "<form noValidate={shouldValidate} />",
      errors: [{ messageId: "missingNoValidate" }],
    },
    {
      code: '<form noValidate="true" />',
      errors: [{ messageId: "missingNoValidate" }],
    },
    {
      code: 'window["alert"]("Saved");',
      errors: [{ messageId: "browserDialog" }],
    },
    {
      code: "window.alert('Saved');",
      errors: [{ messageId: "browserDialog" }],
    },
    {
      code: "globalThis.confirm('Continue?');",
      errors: [{ messageId: "browserDialog" }],
    },
    {
      code: 'globalThis["prompt"]("Name?");',
      errors: [{ messageId: "browserDialog" }],
    },
    {
      code: "form.reportValidity();",
      errors: [{ messageId: "browserValidation" }],
    },
    {
      code: "input.setCustomValidity('Invalid');",
      errors: [{ messageId: "browserValidation" }],
    },
    {
      code: 'form["reportValidity"]();',
      errors: [{ messageId: "browserValidation" }],
    },
  ],
});
