import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noSimulatedAsyncDelayRule } from "@/rules/no-simulated-async-delay.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed tests for timer-driven Promise delay detection.
 *
 * @remarks
 * The valid cases preserve non-request UI timers and Promise work; invalid
 * cases exercise direct, member, and nested timer calls inside executors.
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

ruleTester.run("no-simulated-async-delay", noSimulatedAsyncDelayRule, {
  valid: [
    "setTimeout(() => { setQueryPending(false); }, 250);",
    "const timer = window.setTimeout(() => { setOpen(false); }, 5000);",
    "new Promise((resolve) => { resolve(load()); });",
    "new Promise(async (resolve) => { resolve(await fetchData()); });",
    "new Promise((resolve) => { requestAnimationFrame(() => resolve()); });",
    "new Promise((resolve) => { const cleanup = () => { resolve(); }; cleanup(); });",
    "setTimeout(resolve, 100);",
  ],
  invalid: [
    {
      code: "new Promise((resolve) => { setTimeout(resolve, 1000); });",
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "new Promise((resolve) => { window.setTimeout(() => resolve(), 300); });",
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "new Promise((resolve, reject) => { const timer = setInterval(() => reject(new Error('x')), 50); });",
      errors: [{ messageId: "forbidden" }],
    },
    {
      code: "new Promise(function (resolve) { if (ready) { globalThis.setTimeout(resolve, 10); } });",
      errors: [{ messageId: "forbidden" }],
    },
  ],
});
