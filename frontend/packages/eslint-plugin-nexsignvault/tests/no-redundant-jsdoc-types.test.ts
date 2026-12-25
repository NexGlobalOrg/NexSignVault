import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noRedundantJSDocTypesRule } from "@/rules/no-redundant-jsdoc-types.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * RuleTester configured for TypeScript declarations and JavaScript-style docs.
 *
 * @remarks
 * The rule uses syntax-level return analysis and does not require a project
 * type checker.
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

ruleTester.run("no-redundant-jsdoc-types", noRedundantJSDocTypesRule, {
  valid: [
    `/**
       * Performs a side effect.
       *
       * @returns {void} Nothing; the state is updated in place.
       */
      function updateState(): void {}`,
    `/**
       * Performs a side effect from an untyped JavaScript function.
       *
       * @returns {void} Nothing; the state is updated in place.
       */
      function updateState() {}`,
    `/**
       * Performs a side effect while defining a callback.
       *
       * @returns {void} Nothing; the callback is only registered.
       */
      function registerCallback(): void {
        const callback = () => "not the outer function's return";
      }`,
    `/**
       * Reads a value.
       *
       * @param name The value's key.
       * @returns The value.
       */
      function readValue(name: string): string {
        return name;
      }`,
  ],
  invalid: [
    {
      code: `/**
         * Reads a value.
         *
         * @param {string} name The value's key.
         * @returns The value.
         */
        function readValue(name: string): string {
          return name;
        }`,
      errors: [{ messageId: "parameterType" }],
    },
    {
      code: `/**
         * Reads a value.
         *
         * @returns {string} The value.
         */
        function readValue(): string {
          return "value";
        }`,
      errors: [{ messageId: "returnType" }],
    },
    {
      code: `/**
         * Reads a value.
         *
         * @returns {void} Nothing.
         */
        function readValue(): string {
          return "value";
        }`,
      errors: [{ messageId: "invalidVoidReturnType" }],
    },
    {
      code: `/**
         * Resolves asynchronously.
         *
         * @returns {void} Nothing.
         */
        async function resolveAsync(): Promise<void> {}`,
      errors: [{ messageId: "invalidVoidReturnType" }],
    },
  ],
});
