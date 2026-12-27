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
 * Property names whose literal numeric-offset value would act as timezone identity.
 *
 * @remarks Numeric offsets remain valid as arithmetic or search metadata in
 * other properties and expressions; timezone identities must be IANA names.
 *
 */
const timezoneIdentityPropertyNames = new Set(["timeZone", "zone"]);

/**
 * Length of the UTC or GMT prefix stripped before numeric offset detection.
 *
 * @remarks The prefix is optional and carries no sign information.
 *
 */
const OFFSET_PREFIX_LENGTH = 3;
/**
 * Width of a two-digit offset field.
 *
 * @remarks Minute fields always use this width, and compact offsets use two
 * trailing minute digits.
 *
 */
const OFFSET_FIELD_WIDTH = 2;
/**
 * Maximum width of one compact offset field.
 *
 * @remarks This allows hour-plus-minute compact values such as `0545`.
 *
 */
const MAXIMUM_OFFSET_FIELD_WIDTH = 4;
/**
 * Number of colon-separated offset components when minutes are present.
 *
 * @remarks Compact offsets contain only one component.
 *
 */
const OFFSET_PART_COUNT = 2;
/**
 * Checks whether static text represents a numeric UTC/GMT offset.
 *
 * @remarks Forms such as `-03:00`, `+05:45`, `+0545`, and `GMT+2` are not
 * timezone identities; `UTC` itself and IANA names are allowed.
 *
 * @param value - Static text assigned to a timezone identity property.
 *
 * @returns Whether the text is a fixed numeric offset.
 *
 */
function isNumericOffset(value: string): boolean {
  const normalized = stripOffsetPrefix(value.trim().toUpperCase());
  const hasSign = hasOffsetSign(normalized);
  if (!hasSign) return false;
  const fields = normalized.slice(1).split(":");
  return areValidOffsetFields(fields);
}

/**
 * Checks whether offset text begins with an explicit numeric sign.
 *
 * @remarks Only a plus or minus sign makes a literal a fixed offset.
 *
 * @param value - Normalized candidate offset text.
 *
 * @returns Whether a leading numeric sign is present.
 *
 */
function hasOffsetSign(value: string): boolean {
  const hasPlusSign = value.startsWith("+");
  const hasMinusSign = value.startsWith("-");
  return hasPlusSign || hasMinusSign;
}

/**
 * Removes an optional UTC or GMT prefix before sign detection.
 *
 * @remarks A bare `UTC` remains unprefixed and is therefore not numeric.
 *
 * @param value - Uppercase trimmed candidate text.
 *
 * @returns Text without a recognized prefix.
 *
 */
function stripOffsetPrefix(value: string): string {
  const hasUtcPrefix = value.startsWith("UTC");
  const hasGmtPrefix = value.startsWith("GMT");
  const hasPrefix = hasUtcPrefix || hasGmtPrefix;
  const hasPrefixText = hasPrefix && value.length >= OFFSET_PREFIX_LENGTH;
  return hasPrefixText ? value.slice(OFFSET_PREFIX_LENGTH) : value;
}

/**
 * Checks offset hour/minute text fields for structural validity.
 *
 * @remarks Digits are validated after widths so malformed separators fail
 * without numeric parsing.
 *
 * @param fields - Text fields split from the signed offset value.
 *
 * @returns Whether the fields resemble an offset literal.
 *
 */
function areValidOffsetFields(fields: readonly string[]): boolean {
  const hasValidFieldCount =
    fields.length === 1 || fields.length === OFFSET_PART_COUNT;
  if (!hasValidFieldCount) return false;
  const hourText = fields[0] ?? "";
  const minuteText = fields[1];
  const hasValidWidths = areValidFieldWidths(hourText, minuteText);
  if (!hasValidWidths) return false;
  return areOffsetFieldsDigits(hourText, minuteText);
}

/**
 * Checks field widths for colon-separated and compact offset text.
 *
 * @remarks Compact values may contain only hours or a four-digit hour/minute
 * pair; explicit colon fields always carry a two-digit minute part.
 *
 * @param hourText - Hour component text.
 *
 * @param minuteText - Minute component text when a colon was present.
 *
 * @returns Whether the field widths are structurally valid.
 *
 */
function areValidFieldWidths(
  hourText: string,
  minuteText: string | undefined,
): boolean {
  const hasHourWidth =
    hourText.length >= 1 && hourText.length <= MAXIMUM_OFFSET_FIELD_WIDTH;
  const hasMinute = minuteText !== undefined;
  const hasValidMinuteWidth = hasMinute
    ? minuteText.length === OFFSET_FIELD_WIDTH
    : true;
  const hasValidWidths = hasHourWidth && hasValidMinuteWidth;
  return hasValidWidths;
}

/**
 * Checks that present offset components contain only ASCII digits.
 *
 * @remarks Absent minute text is valid for whole-hour offsets.
 *
 * @param hourText - Hour component text.
 *
 * @param minuteText - Minute component text when provided.
 *
 * @returns Whether all present components contain only ASCII digits.
 *
 */
function areOffsetFieldsDigits(
  hourText: string,
  minuteText: string | undefined,
): boolean {
  const hasHourDigits = isAsciiDigits(hourText);
  const hasMinute = minuteText !== undefined;
  const hasValidMinuteDigits = hasMinute ? isAsciiDigits(minuteText) : true;
  const hasDigits = hasHourDigits && hasValidMinuteDigits;
  return hasDigits;
}

/**
 * Checks that text contains only ASCII decimal digits.
 *
 * @remarks Lexicographic comparison accepts only the ASCII digit range.
 *
 * @param value - Text field to validate.
 *
 * @returns Whether all characters are ASCII digits.
 *
 */
function isAsciiDigits(value: string): boolean {
  const hasCharacters = value.length > 0;
  if (!hasCharacters) return false;
  for (const character of value) {
    const isAtLeastZero = character >= "0";
    const isAtMostNine = character <= "9";
    const isDigit = isAtLeastZero && isAtMostNine;
    if (!isDigit) return false;
  }
  return true;
}

/**
 * Reads a static string value from a literal-like expression.
 *
 * @remarks Template literals without substitutions are treated as static.
 *
 * @param node - Expression whose static string value is resolved.
 *
 * @returns Static text or null for dynamic expressions.
 *
 */
function getStaticStringValue(node: TSESTree.Node): string | null {
  const isLiteral = node.type === AST_NODE_TYPES.Literal;
  if (isLiteral) {
    const isStringValue = typeof node.value === "string";
    if (isStringValue) return node.value;
  }
  const isTemplate = node.type === AST_NODE_TYPES.TemplateLiteral;
  if (isTemplate) {
    const isStaticTemplate = node.expressions.length === 0;
    if (isStaticTemplate) return node.quasis[0]?.value.cooked ?? null;
  }
  return null;
}

/**
 * Reads an object property's static key name.
 *
 * @remarks Computed string keys and identifier keys are both recognized.
 *
 * @param property - Object property being inspected.
 *
 * @returns Static key text or null for unsupported computed keys.
 *
 */
function getPropertyKeyName(property: TSESTree.Property): string | null {
  const key = property.key;
  const isIdentifier = key.type === AST_NODE_TYPES.Identifier;
  if (isIdentifier) return key.name;
  const isLiteral = key.type === AST_NODE_TYPES.Literal;
  if (isLiteral) {
    const isStringKey = typeof key.value === "string";
    if (isStringKey) return key.value;
  }
  const isTemplate = key.type === AST_NODE_TYPES.TemplateLiteral;
  if (isTemplate) {
    const hasNoExpressions = key.expressions.length === 0;
    if (hasNoExpressions) return key.quasis[0]?.value.cooked ?? null;
  }
  return null;
}

/**
 * Rejects numeric UTC offsets used as a timezone identity.
 *
 * @remarks This targets object literals assigning a numeric offset to
 * `timeZone` or `zone`. Offset literals remain valid for arithmetic, search,
 * and presentation metadata; they are never persisted or passed as IANA
 * timezone identifiers because they cannot represent DST or regional rules.
 *
 */
export const noTimezoneOffsetIdentifierRule = createRule({
  name: "no-timezone-offset-identifier",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject numeric UTC offsets used as timezone identifiers in timeZone or zone properties.",
    },
    messages: {
      offsetIdentifier:
        "Do not use fixed offset '{{offset}}' as a timezone identifier; store a validated IANA timezone name instead.",
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    return {
      ["Property"](node) {
        const keyName = getPropertyKeyName(node);
        const isIdentityProperty =
          keyName !== null && timezoneIdentityPropertyNames.has(keyName);
        if (!isIdentityProperty) return;
        const staticValue = getStaticStringValue(node.value);
        const isOffset = staticValue !== null && isNumericOffset(staticValue);
        if (!isOffset) return;
        context.report({
          node,
          messageId: "offsetIdentifier",
          data: { offset: staticValue },
        });
      },
    };
  },
});
