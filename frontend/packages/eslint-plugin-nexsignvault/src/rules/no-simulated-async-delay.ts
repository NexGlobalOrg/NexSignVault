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
 * Timer functions that schedule callbacks outside the Promise lifecycle.
 *
 * @remarks
 * These timers remain valid for UI debounce, dismissal, cleanup, and timeout
 * concerns; the rule rejects only their use to settle a Promise artificially.
 *
 */
const timerFunctionNames = new Set(["setInterval", "setTimeout"]);

/**
 * Plain function node shapes accepted as Promise executor callbacks.
 *
 * @remarks
 * Class methods and bound references are not statically analyzed here.
 *
 */
type ExecutorCandidate = TSESTree.Node | undefined;

/**
 * Object shape inspected when narrowing unknown values to AST nodes.
 *
 * @remarks
 * Only the discriminant `type` tag is read; values without a string tag are
 * rejected as non-nodes.
 *
 */
interface TypeTaggedValue {
  /**
   * Optional AST node type discriminant.
   *
   * @remarks
   * Absent on plain objects and primitives considered during traversal.
   *
   */
  readonly type?: unknown;
}

/**
 * Determines whether a call expression invokes a timer function.
 *
 * @remarks
 * Both direct identifiers and member calls such as `window.setTimeout` are
 * recognized without resolving global object bindings.
 *
 * @param node - Call expression to classify.
 *
 * @returns Whether the call targets `setTimeout` or `setInterval`.
 *
 */
function isTimerCall(node: TSESTree.CallExpression): boolean {
  const callee = node.callee;
  const isIdentifierCallee = callee.type === AST_NODE_TYPES.Identifier;

  if (isIdentifierCallee) {
    return timerFunctionNames.has(callee.name);
  }

  const isMemberCallee = callee.type === AST_NODE_TYPES.MemberExpression;
  if (!isMemberCallee) return false;
  const property = callee.property;
  const isIdentifierProperty = property.type === AST_NODE_TYPES.Identifier;
  const isLiteralProperty =
    property.type === AST_NODE_TYPES.Literal &&
    typeof property.value === "string";
  let propertyName: string | null = null;

  if (isIdentifierProperty) {
    propertyName = property.name;
  } else if (isLiteralProperty) {
    propertyName = property.value;
  }

  return propertyName !== null && timerFunctionNames.has(propertyName);
}

/**
 * Collects AST node children from a single traversed node property.
 *
 * @remarks
 * Parent links are excluded by the caller, so only node values and arrays of
 * node values are returned here.
 *
 * @param value - Property value read from an AST node.
 *
 * @returns Child nodes contained in the property value.
 *
 */
function getChildNodes(value: unknown): readonly TSESTree.Node[] {
  const isArrayValue = Array.isArray(value);

  if (isArrayValue) {
    return value.filter(isAstNode);
  }

  const isNodeValue = isAstNode(value);

  if (!isNodeValue) {
    return [];
  }

  return [value];
}

/**
 * Pushes the traversable children of a node onto the pending stack.
 *
 * @remarks
 * The `parent` link is skipped so traversal never walks back up the tree; the
 * visited set makes the traversal terminate on shared node references.
 *
 * @param node - Node whose properties are traversed.
 *
 * @param stack - Mutable traversal stack receiving child nodes.
 *
 * @returns Nothing; discovered children are appended to the stack.
 *
 */
function enqueueChildNodes(node: TSESTree.Node, stack: TSESTree.Node[]): void {
  for (const key of Object.keys(node)) {
    const isParentLink = key === "parent";

    if (isParentLink) {
      continue;
    }

    const value: unknown = node[key as keyof TSESTree.Node];
    const childNodes = getChildNodes(value);
    stack.push(...childNodes);
  }
}

/**
 * Checks whether an expression contains a timer call anywhere in its subtree.
 *
 * @remarks
 * Nested Promise executors, conditional branches, and callbacks are inspected
 * so a delayed resolution cannot hide behind helper expressions.
 *
 * @param node - Executor expression to search.
 *
 * @returns Whether any timer call references the executor.
 *
 */
function containsTimerCall(node: TSESTree.Node): boolean {
  const stack: TSESTree.Node[] = [node];
  const visited = new WeakSet<TSESTree.Node>();

  while (stack.length > 0) {
    const current = stack.pop();
    const isCurrentMissing = current === undefined;

    if (isCurrentMissing) {
      break;
    }

    const isCurrentVisited = visited.has(current);

    if (isCurrentVisited) {
      continue;
    }

    visited.add(current);
    const isTimerCallExpression =
      current.type === AST_NODE_TYPES.CallExpression && isTimerCall(current);

    if (isTimerCallExpression) {
      return true;
    }

    enqueueChildNodes(current, stack);
  }

  return false;
}

/**
 * Narrows unknown traversal values to AST nodes.
 *
 * @remarks
 * Generic property traversal encounters primitives and non-node values that
 * are excluded from recursive inspection. Parent links are skipped and visited
 * nodes are tracked so traversal always terminates.
 *
 * @param value - Value read from an AST node property.
 *
 * @returns Whether the value is a node with a recognized node type.
 *
 */
function isAstNode(value: unknown): value is TSESTree.Node {
  const isObject = typeof value === "object" && value !== null;

  if (!isObject) return false;

  const candidate = value as TypeTaggedValue;
  return typeof candidate.type === "string";
}

/**
 * Determines whether an expression constructs a Promise.
 *
 * @remarks
 * The rule recognizes the standard global identifier form used throughout the
 * application; aliased constructors are left for review.
 *
 * @param node - New expression to inspect.
 *
 * @returns Whether the expression constructs `Promise`.
 *
 */
function isPromiseConstructor(node: TSESTree.NewExpression): boolean {
  const callee = node.callee;
  return callee.type === AST_NODE_TYPES.Identifier && callee.name === "Promise";
}

/**
 * Reads the executor argument from a Promise constructor call.
 *
 * @remarks
 * Only inline arrow and function expressions are inspected because their body
 * is statically attributable to the artificial delay.
 *
 * @param expression - Promise constructor expression.
 *
 * @returns The inline executor node, or null when unavailable.
 *
 */
function getInlineExecutor(
  expression: TSESTree.NewExpression,
): TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression | null {
  const executor: ExecutorCandidate = expression.arguments[0];
  const isInlineFunction =
    executor !== undefined &&
    (executor.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      executor.type === AST_NODE_TYPES.FunctionExpression);

  if (isInlineFunction) {
    return executor;
  }

  return null;
}

/**
 * Rejects timer-based Promise delays that simulate asynchronous request work.
 *
 * @remarks
 * Loading states must derive from actual API promises. UI-lifecycle timers
 * such as search debounce, toast dismissal, URL cleanup, and request timeouts
 * remain valid because resolving a Promise with a timer is not their purpose.
 * The rule flags a `setTimeout` or `setInterval` call inside an inline Promise
 * executor, which is the common artificial-delay pattern.
 *
 */
export const noSimulatedAsyncDelayRule = createRule({
  name: "no-simulated-async-delay",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject timer-based Promise delays that fabricate asynchronous loading or request completion.",
    },
    messages: {
      forbidden:
        "Do not settle a Promise with setTimeout or setInterval to simulate async loading; drive loading state from the actual API request promise.",
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    return {
      ["NewExpression"](node) {
        const isPromise = isPromiseConstructor(node);
        if (!isPromise) return;
        const executor = getInlineExecutor(node);
        const hasExecutor = executor !== null;
        if (!hasExecutor) return;
        const hasTimerCall = containsTimerCall(executor);
        if (hasTimerCall) {
          context.report({ node, messageId: "forbidden" });
        }
      },
    };
  },
});
