import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";
import ts from "typescript";

import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

/**
 * Message identifiers supported by semantic-condition diagnostics.
 *
 * @remarks
 * Ordinary and JSX logical conditions have distinct message identifiers.
 *
 */
type SemanticConditionMessageId = "semanticCondition" | "jsxCondition";
/**
 * ESLint context type for semantic-condition reports.
 *
 * @remarks
 * The rule accepts no configurable options.
 *
 */
type SemanticConditionContext = TSESLint.RuleContext<
  SemanticConditionMessageId,
  never[]
>;
/**
 * TypeScript parser services required by semantic-condition checks.
 *
 * @remarks
 * The services expose both the type checker and ESTree-to-TypeScript mapping.
 *
 */
type SemanticConditionServices = ReturnType<
  typeof ESLintUtils.getParserServices
>;
/**
 * Signature for reporting an inspected condition.
 *
 * @remarks
 * The message identifier distinguishes regular and JSX conditions.
 *
 */
type ConditionReporter = (
  node: TSESTree.Expression,
  messageId: SemanticConditionMessageId,
) => void;

/**
 * Creates rules with canonical NexSignVault documentation URLs.
 *
 * @remarks
 *
 * Rule pages are linked by the supplied rule name.
 *
 */
const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://nexsignvault.dev/docs/engineering/custom-eslint-rules#${name}`,
);

/**
 * Checks whether a TypeScript type is exclusively boolean-valued.
 *
 * @remarks
 *
 * Non-empty unions are accepted only when every member is a boolean or boolean
 * literal; other types are checked through their type flags.
 *
 * @param type - Type to inspect.
 *
 * @returns Whether the type represents a boolean value.
 *
 */
function isBooleanType(type: ts.Type): boolean {
  const booleanFlags = ts.TypeFlags.Boolean | ts.TypeFlags.BooleanLiteral;
  const isUnionType = type.isUnion();

  if (isUnionType) {
    return (
      type.types.length > 0 &&
      type.types.every((member) => (member.flags & booleanFlags) !== 0)
    );
  }

  return (type.flags & booleanFlags) !== 0;
}

/**
 * Extracts an identifier expression without an unsafe cast.
 *
 * @remarks
 * Non-identifier expressions return null.
 *
 * @param expression - Expression to inspect.
 *
 * @returns Identifier node, or null when the expression is not an identifier.
 *
 */
function getIdentifier(expression: TSESTree.Node): TSESTree.Identifier | null {
  const isIdentifier = expression.type === AST_NODE_TYPES.Identifier;

  if (isIdentifier) {
    return expression;
  }

  return null;
}

/**
 * Checks whether an expression is the null literal.
 *
 * @remarks
 * Other literal and expression types are not treated as null guards.
 *
 * @param expression - Expression to inspect.
 *
 * @returns Whether the expression is the null literal.
 *
 */
function isNullLiteral(expression: TSESTree.Node): boolean {
  return (
    expression.type === AST_NODE_TYPES.Literal && expression.value === null
  );
}

/**
 * Finds the identifier in a null comparison guard.
 *
 * @remarks
 * Both operand orders and strict or loose equality operators are supported.
 *
 * @param expression - Conditional expression to inspect.
 *
 * @returns Guarded identifier, or null when the expression is not a null check.
 *
 */
function getNullGuardIdentifier(
  expression: TSESTree.Expression,
): TSESTree.Identifier | null {
  const isBinaryExpression =
    expression.type === AST_NODE_TYPES.BinaryExpression;

  if (!isBinaryExpression) {
    return null;
  }

  const isNullComparisonOperator = ["==", "===", "!=", "!=="].includes(
    expression.operator,
  );

  if (!isNullComparisonOperator) {
    return null;
  }

  const leftIdentifier = getIdentifier(expression.left);
  const rightIdentifier = getIdentifier(expression.right);
  const isLeftNullGuard =
    leftIdentifier !== null && isNullLiteral(expression.right);
  const isRightNullGuard =
    rightIdentifier !== null && isNullLiteral(expression.left);

  if (isLeftNullGuard) {
    return leftIdentifier;
  }

  if (isRightNullGuard) {
    return rightIdentifier;
  }

  return null;
}

/**
 * Determines whether an expression belongs to a JSX expression container.
 *
 * @remarks
 *
 * Parentheses represented by transparent expression nodes are traversed until
 * the containing JSX expression is found or the ancestry ends.
 *
 * @param node - Expression whose ancestors are inspected.
 *
 * @returns Whether the expression is contained in JSX.
 *
 */
function isJsxExpression(node: TSESTree.Node): boolean {
  const parentNode = node.parent;
  const hasNoParent = parentNode === undefined;
  if (hasNoParent) {
    return false;
  }

  const isJsxExpressionContainer =
    parentNode.type === AST_NODE_TYPES.JSXExpressionContainer;
  if (isJsxExpressionContainer) {
    return true;
  }

  const isTransparentExpression =
    parentNode.type === AST_NODE_TYPES.LogicalExpression ||
    parentNode.type === AST_NODE_TYPES.ChainExpression ||
    parentNode.type === AST_NODE_TYPES.TSAsExpression ||
    parentNode.type === AST_NODE_TYPES.TSNonNullExpression;
  return isTransparentExpression && isJsxExpression(parentNode);
}

/**
 * Checks whether a condition is a boolean predicate or a null guard.
 *
 * @remarks
 * Boolean predicates must have boolean-only types; null comparisons must
 * compare a named identifier directly to the null literal.
 *
 * @param expression - Conditional expression to evaluate.
 *
 * @param parserServices - TypeScript-aware parser services.
 *
 * @param typeChecker - TypeScript type checker for the current program.
 *
 * @returns Whether the expression is an accepted semantic condition.
 *
 */
function isSemanticCondition(
  expression: TSESTree.Expression,
  parserServices: SemanticConditionServices,
  typeChecker: ts.TypeChecker,
): boolean {
  const nullGuardIdentifier = getNullGuardIdentifier(expression);
  const hasNullGuardIdentifier = nullGuardIdentifier !== null;

  if (hasNullGuardIdentifier) {
    return true;
  }

  const expressionTypeScriptNode =
    parserServices.esTreeNodeToTSNodeMap.get(expression);
  const isExpressionBoolean = isBooleanType(
    typeChecker.getTypeAtLocation(expressionTypeScriptNode),
  );

  if (!isExpressionBoolean) {
    return true;
  }

  const isIdentifier = expression.type === AST_NODE_TYPES.Identifier;
  const isNegatedIdentifier =
    expression.type === AST_NODE_TYPES.UnaryExpression &&
    expression.operator === "!" &&
    expression.argument.type === AST_NODE_TYPES.Identifier;
  const hasBooleanIdentifier = isIdentifier || isNegatedIdentifier;

  if (!hasBooleanIdentifier) {
    return false;
  }

  return true;
}

/**
 * Creates a reporter for semantic conditions.
 *
 * @remarks
 * The reporter closes over the rule context and TypeScript services.
 *
 * @param context - ESLint context used to report invalid conditions.
 *
 * @param parserServices - TypeScript-aware parser services.
 *
 * @param typeChecker - TypeScript type checker for the current program.
 *
 * @returns Reporter for regular and JSX conditions.
 *
 * @sideEffects The returned reporter adds an ESLint diagnostic for invalid conditions.
 *
 */
function createConditionReporter(
  context: SemanticConditionContext,
  parserServices: SemanticConditionServices,
  typeChecker: ts.TypeChecker,
): ConditionReporter {
  return (node, messageId) => {
    const isSemantic = isSemanticCondition(node, parserServices, typeChecker);

    if (!isSemantic) {
      context.report({ node, messageId });
    }
  };
}

/**
 * ESLint rule requiring named boolean predicates in conditions.
 *
 * @remarks
 *
 * It accepts boolean identifiers, their negations, and direct null guards;
 * otherwise it reports ordinary conditions or JSX logical conditions.
 *
 * @example
 *
 * Configure `"nexsignvault/semantic-conditions": "error"` in an ESLint rule set.
 */
export const semanticConditionsRule = createRule({
  name: "semantic-conditions",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require named boolean predicates or direct null guards in conditions.",
    },
    schema: [],
    messages: {
      semanticCondition:
        "Extract this condition into a meaningful boolean variable, then use only that variable or its negation.",
      jsxCondition:
        "Extract this JSX conditional into one meaningful boolean variable before rendering.",
    },
    defaultOptions: [],
  },
  /**
   * Builds visitors that validate conditions using TypeScript type information.
   *
   * @remarks
   *
   * Parser services must provide a program so identifiers can be checked
   * against their resolved TypeScript types.
   *
   * @param context - ESLint context for the current source file.
   *
   * @returns A visitor map for conditional and logical expressions.
   *
   * @throws {Error} - When the parser does not provide TypeScript services.
   *
   */
  create(context) {
    const parserServices = ESLintUtils.getParserServices(context);
    const typeChecker = parserServices.program.getTypeChecker();
    const reportCondition = createConditionReporter(
      context,
      parserServices,
      typeChecker,
    );

    return {
      [AST_NODE_TYPES.IfStatement](node) {
        reportCondition(node.test, "semanticCondition");
      },
      [AST_NODE_TYPES.ConditionalExpression](node) {
        reportCondition(node.test, "semanticCondition");
      },
      [AST_NODE_TYPES.LogicalExpression](node) {
        const isJsx = isJsxExpression(node);
        const isNestedLogicalExpression =
          node.parent.type === AST_NODE_TYPES.LogicalExpression;
        const isRootJsxLogicalExpression = isJsx && !isNestedLogicalExpression;
        if (isRootJsxLogicalExpression) {
          reportCondition(node.left, "jsxCondition");
        }
      },
    };
  },
});
