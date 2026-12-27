import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

/**
 * Reads a statically known string value from a JSX attribute.
 *
 * @remarks
 * String literal attributes and expression containers wrapping a string literal
 * are resolved; dynamic expressions are left for runtime code review.
 *
 * @param value - JSX attribute value node, or null for boolean attributes.
 *
 * @returns The static string value, or null when no literal was written.
 *
 */
export function getStaticStringValue(
  value: TSESTree.JSXAttribute["value"],
): string | null {
  if (value === null) {
    return null;
  }

  const isLiteralValue = value.type === AST_NODE_TYPES.Literal;

  if (isLiteralValue) {
    const isStringValue = typeof value.value === "string";

    if (!isStringValue) {
      return null;
    }

    return value.value;
  }

  const isExpressionContainer =
    value.type === AST_NODE_TYPES.JSXExpressionContainer;

  if (!isExpressionContainer) {
    return null;
  }

  const expression = value.expression;
  const isStringLiteral =
    expression.type === AST_NODE_TYPES.Literal &&
    typeof expression.value === "string";

  if (isStringLiteral) {
    return expression.value;
  }

  return null;
}

/**
 * Narrows a JSX attribute name to a simple identifier.
 *
 * @remarks
 * Namespaced attribute names are excluded because their local part is not
 * written as a plain styling or component attribute name.
 *
 * @param name - JSX attribute name to inspect.
 *
 * @returns Whether the name is a simple JSX identifier.
 *
 */
function isSimpleJsxName(
  name: TSESTree.JSXAttribute["name"],
): name is TSESTree.JSXIdentifier {
  return name.type === AST_NODE_TYPES.JSXIdentifier;
}

/**
 * Reads a simple JSX attribute name, ignoring namespaced attributes.
 *
 * @remarks
 * Spread attributes and namespaced names are not styling overrides that rules
 * can classify directly.
 *
 * @param node - Attribute to inspect.
 *
 * @returns The simple attribute name, or null for other attribute syntax.
 *
 */
export function getSimpleAttributeName(
  node: TSESTree.JSXAttribute,
): string | null {
  const { name } = node;
  const isSimpleName = isSimpleJsxName(name);

  if (!isSimpleName) {
    return null;
  }

  return name.name;
}
