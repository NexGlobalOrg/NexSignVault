import path from "node:path";

import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

/**
 * Creates rules with canonical NexSignVault documentation URLs.
 *
 * @remarks Each rule name links to its matching custom-rule documentation section.
 *
 */
const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://nexsignvault.dev/docs/engineering/custom-eslint-rules#${name}`,
);

/**
 * Native date methods that read or format host-local fields.
 *
 * @remarks Formatting and calendar field reads enforce an explicit timezone
 * policy through shared utilities; epoch and UTC accessors remain unrestricted.
 *
 */
const localDateMethodNames = new Set([
  "getDate",
  "getDay",
  "getFullYear",
  "getHours",
  "getMilliseconds",
  "getMinutes",
  "getMonth",
  "getSeconds",
  "getTimezoneOffset",
  "getYear",
  "setDate",
  "setFullYear",
  "setHours",
  "setMilliseconds",
  "setMinutes",
  "setMonth",
  "setSeconds",
  "setYear",
  "toLocaleDateString",
  "toLocaleString",
  "toLocaleTimeString",
]);

/**
 * Native serialization methods that bypass the canonical UTC serializer.
 *
 * @remarks Milliseconds (`getTime`) are arithmetic; ISO and JSON string
 * serialization are boundary behavior.
 *
 */
const timestampSerializationMethodNames = new Set(["toISOString", "toJSON"]);

/**
 * Canonical files allowed to own low-level timezone and serialization work.
 *
 * @remarks Keep this allowlist narrow: application and feature code must use
 * the shared formatting and validation helpers instead.
 *
 */
const approvedTimeZoneFiles = new Set([
  "src/shared/formatting/presentation-formatters.ts",
  "src/shared/timezone/local-date-time-internals.ts",
  "src/shared/timezone/time-zone-options.ts",
  "src/shared/timezone/time-zone.ts",
  "packages/validation/src/time/iana-time-zone.ts",
  "packages/validation/src/time/utc-timestamp.ts",
]);

/**
 * Checks whether a file is the shared UTC/timezone implementation boundary.
 *
 * @remarks Paths are normalized to forward slashes and compared relative to the
 * lint working directory, keeping the allowlist portable across platforms.
 *
 * @param filename - ESLint file path reported for the current source.
 *
 * @returns Whether the file is an approved shared implementation.
 *
 */
function isApprovedTimeZoneFile(filename: string): boolean {
  const relativeFilename = path
    .relative(process.cwd(), filename)
    .replaceAll("\\", "/");
  return approvedTimeZoneFiles.has(relativeFilename);
}

/**
 * Reads a static property name from a member expression.
 *
 * @remarks Computed string properties are recognized when their key is a
 * string literal or a template literal without expressions.
 *
 * @param member - Member expression whose property is inspected.
 *
 * @returns Static property name, or null for dynamic properties.
 *
 */
function getMemberName(member: TSESTree.MemberExpression): string | null {
  const property = member.property;
  const isIdentifier = property.type === AST_NODE_TYPES.Identifier;
  if (isIdentifier) return property.name;
  const isLiteral = property.type === AST_NODE_TYPES.Literal;
  const isStringLiteral = isLiteral && typeof property.value === "string";
  if (isStringLiteral) return property.value;
  const isTemplate = property.type === AST_NODE_TYPES.TemplateLiteral;
  const hasNoExpressions = isTemplate && property.expressions.length === 0;
  if (hasNoExpressions) return property.quasis[0]?.value.cooked ?? null;
  return null;
}

/**
 * Message identifiers for prohibited native Date method concerns.
 *
 * @remarks Keeping the union explicit aligns rule reporting with message IDs.
 *
 */
type DateMethodConcern = "localDate" | "serialization";

/**
 * Classifies a native Date method by its timezone policy concern.
 *
 * @remarks Local accessors and mutators can silently depend on device settings;
 * serialization methods bypass canonical UTC output. Other methods return null.
 *
 * @param member - Member expression being read or called.
 *
 * @returns Concern category for the method, or null when unrestricted.
 *
 */
function getDateMethodConcern(
  member: TSESTree.MemberExpression,
): DateMethodConcern | null {
  const name = getMemberName(member);
  if (name === null) return null;
  const isLocalDateMethod = localDateMethodNames.has(name);
  if (isLocalDateMethod) return "localDate";
  const isSerializationMethod = timestampSerializationMethodNames.has(name);
  if (isSerializationMethod) return "serialization";
  return null;
}

/**
 * Checks whether an expression references the native Intl date formatter.
 *
 * @remarks Direct Intl construction duplicates explicit locale/timezone
 * presentation logic owned by shared formatting and timezone helpers.
 *
 * @param node - Expression being inspected.
 *
 * @returns Whether the expression is an Intl.DateTimeFormat reference.
 *
 */
function isIntlDateTimeFormat(node: TSESTree.Node): boolean {
  const isMember = node.type === AST_NODE_TYPES.MemberExpression;
  if (!isMember) return false;
  const object = node.object;
  const isIntlObject =
    object.type === AST_NODE_TYPES.Identifier && object.name === "Intl";
  const property = node.property;
  const isDateTimeFormat =
    property.type === AST_NODE_TYPES.Identifier &&
    property.name === "DateTimeFormat";
  return isIntlObject && isDateTimeFormat;
}

/**
 * Rejects direct local timezone access and serialization outside shared helpers.
 *
 * @remarks This rule is intentionally structural. It catches direct Date method
 * calls that bypass centralized formatting and UTC serialization, while
 * allowing approved shared timezone and validation implementation files. It does
 * not prohibit epoch arithmetic, UTC date construction, or timezone identity
 * validation; those remain available for range and conversion calculations.
 *
 */
export const noTimezoneBypassRule = createRule({
  name: "no-timezone-bypass",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject direct local Date formatting/accessors and non-canonical timestamp serialization outside approved shared utilities.",
    },
    messages: {
      localDate:
        "Do not use host-local Date method '{{methodName}}' outside shared formatting/timezone helpers; use the canonical locale + IANA timezone formatter or timezone utility.",
      serialization:
        "Do not serialize timestamps with '{{methodName}}' outside the shared UTC serializer; use serializeUtcTimestamp so API and persistence values remain RFC 3339 UTC with Z.",
      formattingBypass:
        "Do not construct Intl.DateTimeFormat outside shared formatting/timezone helpers; use the centralized locale + IANA timezone presentation utility.",
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    const hasStringFilename = typeof context.filename === "string";
    const filename = hasStringFilename ? context.filename : "";
    const isApprovedFile = isApprovedTimeZoneFile(filename);
    if (isApprovedFile) return {};
    return {
      ["CallExpression"](node) {
        const isFormatterCall = isIntlDateTimeFormat(node.callee);
        if (isFormatterCall) {
          context.report({ node, messageId: "formattingBypass" });
        }
      },
      ["MemberExpression"](node) {
        const concern = getDateMethodConcern(node);
        if (concern === null) return;
        const methodName = getMemberName(node) ?? "";
        context.report({
          node,
          messageId: concern,
          data: { methodName },
        });
      },
      ["NewExpression"](node) {
        const isFormatterConstruction = isIntlDateTimeFormat(node.callee);
        if (isFormatterConstruction) {
          context.report({ node, messageId: "formattingBypass" });
        }
      },
    };
  },
});
