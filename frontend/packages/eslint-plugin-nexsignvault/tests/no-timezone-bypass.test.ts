import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noTimezoneBypassRule } from "@/rules/no-timezone-bypass.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Parser-backed tests for UTC/timezone policy bypass detection.
 *
 * @remarks Valid cases preserve UTC arithmetic and approved shared utility
 * boundaries; invalid cases cover local formatting, host-local accessors and
 * direct timestamp serialization in application source.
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
const APPLICATION_FILENAME = "src/modules/documents/presentation/example.ts";
/**
 * Repeated host-local access expression used across valid and invalid cases.
 *
 * @remarks It proves the only difference is the linted file path.
 *
 */
const LOCAL_HOURS_ACCESS = "new Date().getHours();";

ruleTester.run("no-timezone-bypass", noTimezoneBypassRule, {
  valid: [
    {
      filename: APPLICATION_FILENAME,
      code: "const timestamp = serializeUtcTimestamp(new Date());",
    },
    {
      filename: APPLICATION_FILENAME,
      code: "const epoch = Date.UTC(2026, 0, 1); const next = epoch + 1000;",
    },
    {
      filename: APPLICATION_FILENAME,
      code: "const label = formatDateTime(timestamp, language, zone);",
    },
    {
      filename: "src/shared/formatting/presentation-formatters.ts",
      code: "new Intl.DateTimeFormat(language, { timeZone: zone }).format(new Date());",
    },
    {
      filename: "src/shared/timezone/time-zone.ts",
      code: LOCAL_HOURS_ACCESS,
    },
    {
      filename: "packages/validation/src/time/utc-timestamp.ts",
      code: "instant.toISOString();",
    },
  ],
  invalid: [
    {
      filename: APPLICATION_FILENAME,
      code: LOCAL_HOURS_ACCESS,
      errors: [{ messageId: "localDate" }],
    },
    {
      filename: APPLICATION_FILENAME,
      code: "const label = date.toLocaleDateString(language);",
      errors: [{ messageId: "localDate" }],
    },
    {
      filename: APPLICATION_FILENAME,
      code: "const now = date[`getTimezoneOffset`]();",
      errors: [{ messageId: "localDate" }],
    },
    {
      filename: APPLICATION_FILENAME,
      code: "const iso = instant.toISOString();",
      errors: [{ messageId: "serialization" }],
    },
    {
      filename: APPLICATION_FILENAME,
      code: "const formatter = new Intl.DateTimeFormat(language, { timeZone: zone });",
      errors: [{ messageId: "formattingBypass" }],
    },
    {
      filename: APPLICATION_FILENAME,
      code: "const json = instant.toJSON();",
      errors: [{ messageId: "serialization" }],
    },
  ],
});
