import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noTimezoneOffsetIdentifierRule } from "@/rules/no-timezone-offset-identifier.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed tests for fixed-offset timezone identity detection.
 *
 * @remarks Valid cases preserve IANA identities and ordinary numeric offsets in
 * arithmetic/search data; invalid cases cover object properties that turn an
 * offset into a timezone identity.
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

/**
 * Representative application filename used by rule fixtures.
 *
 * @remarks This path is outside the approved shared utility allowlist.
 *
 */
const APPLICATION_FILENAME = "src/modules/settings/presentation/example.ts";

ruleTester.run(
  "no-timezone-offset-identifier",
  noTimezoneOffsetIdentifierRule,
  {
    valid: [
      {
        filename: APPLICATION_FILENAME,
        code: 'const preference = { mode: "manual", zone: "America/Sao_Paulo" };',
      },
      {
        filename: APPLICATION_FILENAME,
        code: 'const offset = "-03:00"; const total = offset.length;',
      },
      {
        filename: APPLICATION_FILENAME,
        code: 'const format = { offsetLabel: "+05:45" };',
      },
      {
        filename: APPLICATION_FILENAME,
        code: "const preference = { timeZone: getEffectiveZone() };",
      },
    ],
    invalid: [
      {
        filename: APPLICATION_FILENAME,
        code: 'const preference = { mode: "manual", timeZone: "-03:00" };',
        errors: [{ messageId: "offsetIdentifier" }],
      },
      {
        filename: APPLICATION_FILENAME,
        code: 'const preference = { zone: "+05:45" };',
        errors: [{ messageId: "offsetIdentifier" }],
      },
      {
        filename: APPLICATION_FILENAME,
        code: 'const preference = { ["timeZone"]: `UTC+2` };',
        errors: [{ messageId: "offsetIdentifier" }],
      },
    ],
  },
);
