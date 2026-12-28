import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

/**
 * Creates rules with canonical NexSignVault documentation URLs.
 *
 * @remarks
 * Each rule name links to its matching custom-rule documentation section.
 *
 */
const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://nexsignvault.dev/docs/engineering/custom-eslint-rules#${name}`,
);

/**
 * Browser dialog methods that bypass application-owned accessible feedback.
 *
 * @remarks
 * Calls to these global APIs display browser-managed prompts with no
 * application control over localization or interaction semantics.
 *
 */
const nativeDialogMethods = new Set(["alert", "confirm", "prompt"]);

/**
 * Browser validation methods that display browser-managed feedback.
 *
 * @remarks
 * Application forms use schema validation and render errors through localized
 * application components instead.
 *
 */
const browserValidationMethods = new Set([
  "reportValidity",
  "setCustomValidity",
]);

/**
 * Reads a statically identifiable property name from a member expression.
 *
 * @remarks
 * Non-computed identifiers and computed string literals are detectable without
 * evaluating application code.
 *
 * @param node - Member expression whose property is inspected.
 *
 * @returns Its identifier or string-literal property name, or `null`.
 *
 */
function getMemberName(node: TSESTree.MemberExpression): string | null {
  const isIdentifierProperty =
    !node.computed && node.property.type === AST_NODE_TYPES.Identifier;

  if (isIdentifierProperty) {
    return node.property.name;
  }

  const isComputedProperty = node.computed;
  return isComputedProperty ? getStringLiteral(node.property) : null;
}

/**
 * Narrows a syntax node to a string literal.
 *
 * @remarks
 * Dynamic expressions are not evaluated, keeping rule behavior deterministic.
 *
 * @param node - Node to inspect.
 *
 * @returns Its string value, or `null` for non-string nodes.
 *
 */
function getStringLiteral(node: TSESTree.Node): string | null {
  const isStringLiteral =
    node.type === AST_NODE_TYPES.Literal && typeof node.value === "string";

  if (isStringLiteral) {
    return node.value;
  }

  return null;
}

/**
 * Checks whether a form explicitly disables browser constraint-validation UI.
 *
 * @remarks
 * A bare `noValidate` or a statically true value satisfies the form policy;
 * false, dynamic expressions, and missing attributes do not.
 *
 * @param openingElement - JSX form opening element.
 *
 * @returns Whether `noValidate` is present and statically enabled.
 *
 */
function hasNoValidate(openingElement: TSESTree.JSXOpeningElement): boolean {
  return openingElement.attributes.some((attribute) => {
    const isJsxAttribute = attribute.type === AST_NODE_TYPES.JSXAttribute;

    if (!isJsxAttribute) {
      return false;
    }

    const hasNoValidateName =
      attribute.name.type === AST_NODE_TYPES.JSXIdentifier &&
      attribute.name.name === "noValidate";

    if (!hasNoValidateName) {
      return false;
    }

    const value = attribute.value;
    const hasBareBooleanValue = value === null;

    if (hasBareBooleanValue) {
      return true;
    }

    const isExpressionContainer =
      value.type === AST_NODE_TYPES.JSXExpressionContainer;

    if (!isExpressionContainer) {
      return false;
    }

    const isStaticTrueValue =
      value.expression.type === AST_NODE_TYPES.Literal &&
      value.expression.value === true;

    return isStaticTrueValue;
  });
}

/**
 * Rejects browser-owned validation messages and native dialog APIs.
 *
 * @remarks
 * Application forms disable constraint-validation UI while their schema-driven
 * submit handlers remain responsible for surfacing localized feedback.
 *
 * @example
 * Configure `"nexsignvault/no-browser-native-validation": "error"` in the
 * centralized application ESLint configuration.
 */
export const noBrowserNativeValidationRule = createRule({
  name: "no-browser-native-validation",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject browser-native validation and dialog interfaces in application source.",
    },
    schema: [],
    messages: {
      browserDialog:
        "Replace window.{{method}} with an accessible Nex UI dialog, alert, or toast.",
      browserValidation:
        "Do not invoke {{method}}; render validation feedback through application-owned components.",
      missingNoValidate:
        "Add noValidate to application forms so the browser does not display native validation messages.",
    },
    defaultOptions: [],
  },
  create(context) {
    return {
      ["JSXOpeningElement"](node) {
        const isFormElement =
          node.name.type === AST_NODE_TYPES.JSXIdentifier &&
          node.name.name === "form";
        const isFormMissingNoValidate = isFormElement && !hasNoValidate(node);

        if (isFormMissingNoValidate) {
          context.report({ node, messageId: "missingNoValidate" });
        }
      },
      ["MemberExpression"](node) {
        const memberName = getMemberName(node);
        const hasStaticMemberName = memberName !== null;

        if (!hasStaticMemberName) {
          return;
        }

        const isBrowserValidationMethod =
          browserValidationMethods.has(memberName);

        if (isBrowserValidationMethod) {
          context.report({
            node,
            messageId: "browserValidation",
            data: { method: memberName },
          });
          return;
        }

        const isGlobalDialog =
          node.object.type === AST_NODE_TYPES.Identifier &&
          (node.object.name === "window" || node.object.name === "globalThis");
        const isNativeDialogMethod =
          isGlobalDialog && nativeDialogMethods.has(memberName);

        if (isNativeDialogMethod) {
          context.report({
            node,
            messageId: "browserDialog",
            data: { method: memberName },
          });
        }
      },
    };
  },
});
