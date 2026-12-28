import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { documentationRemarksRule } from "@/rules/documentation-remarks.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * RuleTester configured with the workspace TypeScript parser.
 *
 * @remarks
 * The parser settings exercise the same ESTree node shapes used by TypeScript
 * source in the repository.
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

ruleTester.run("documentation-remarks", documentationRemarksRule, {
  valid: [
    `/**
     * Maps a contract to its public representation.
     *
     * @remarks
     * Keeps transport details outside the caller's presentation code.
     * @returns Nothing; the operation updates no returned value.
     */
    function mapContract(): void {}`,
    `function verifyDocumentationText() {
      const note = "TODO: explain later";
      return note;
    }`,
    `/**
     * Stable identifier used by the contract adapter.
     *
     * @remarks
     * The value distinguishes the current adapter contract.
     */
    const CONTRACT_VERSION = "v1";`,
    `/**
     * Email address routed to the envelope recipient.
     *
     * @remarks
     * The API validates the address before storing the draft.
     */
    const recipientEmail = "recipient@example.test";`,
    `/**
     * Renders a labelled action with loading and disabled states.
     *
     * @remarks
     * Consumers supply the visible label and activation callback.
     */
    function Button(): void {}`,
  ],
  invalid: [
    {
      code: 'const CONTRACT_VERSION = "v1";',
      errors: [{ messageId: "missingDocumentation" }],
    },
    {
      code: `/**
       * Maps a contract to its public representation.
       * @returns Nothing; the mapping result is not exposed.
       */
      function mapContract(): void {}`,
      errors: [{ messageId: "missingRemarks" }],
    },
    {
      code: `/**
       * TODO: explain later.
       *
       * @remarks
       * The implementation has not been documented.
       * @returns Nothing; no value is returned.
       */
      function mapContract(): void {}`,
      errors: [{ messageId: "placeholder" }],
    },
    {
      code: "/** Format: email */ const recipientEmail = 'recipient@example.test';",
      errors: [{ messageId: "metadataOnly" }, { messageId: "missingRemarks" }],
    },
    {
      code: "/** @enum {string} */ type EnvelopeStatus = 'draft';",
      errors: [{ messageId: "metadataOnly" }, { messageId: "missingRemarks" }],
    },
    {
      code: "/** @description Envelope status */ type EnvelopeStatus = 'draft';",
      errors: [{ messageId: "metadataOnly" }, { messageId: "missingRemarks" }],
    },
    {
      code: "/** Returns the result. */ function getValue(): string { return ''; }",
      errors: [{ messageId: "missingRemarks" }, { messageId: "placeholder" }],
    },
    {
      code: `/**
        * Identifies an API request.
        * @remarks
        * @returns Nothing; the function only validates the request.
        */
       function validateRequest(): void {}`,
      errors: [{ messageId: "missingRemarksDescription" }],
    },
    {
      code: "/** */ const CONTRACT_VERSION = 'v1';",
      errors: [
        { messageId: "missingDescription" },
        { messageId: "missingRemarks" },
      ],
    },
    {
      code: `/**
        * Renders a button.
        *
        * @remarks
        * The control exposes a labelled action to consumers.
        */
       function Button(): void {}`,
      errors: [{ messageId: "repetitive" }],
    },
    {
      code: `/**
        * Workspace option.
        *
        * @remarks
        * The option displays a selected workspace and invokes its callback.
        */
       const WorkspaceOption = 1;`,
      errors: [{ messageId: "repetitive" }],
    },
  ],
});
