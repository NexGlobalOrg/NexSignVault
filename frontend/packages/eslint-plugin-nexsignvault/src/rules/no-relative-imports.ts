import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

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
 * Checks whether a module specifier begins with a relative path marker.
 *
 * @remarks
 *
 * Non-string values are not treated as module specifiers.
 *
 * @param value - Candidate module specifier.
 *
 * @returns Whether the value is a string beginning with a dot.
 *
 */
function isRelativeSpecifier(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(".");
}

/**
 * String-valued ESTree literal narrowed for module-specifier handling.
 *
 * @remarks
 * It excludes literal nodes whose runtime value is not a string.
 *
 */
type StringLiteralNode = TSESTree.Literal & {
  /**
   * Runtime string held by the module-specifier literal.
   *
   * @remarks
   * The type guard guarantees this value is a string.
   *
   */
  value: string;
};

/**
 * Narrows an ESTree node to a string literal.
 *
 * @remarks
 *
 * Only literal nodes whose runtime value is a string are accepted.
 *
 * @param node - Syntax node to inspect.
 *
 * @returns Whether the node is a string-valued literal.
 *
 */
function isStringLiteral(node: TSESTree.Node): node is StringLiteralNode {
  return node.type === AST_NODE_TYPES.Literal && typeof node.value === "string";
}

/**
 * Checks whether a call is a single-argument CommonJS `require`.
 *
 * @remarks
 *
 * The rule only analyzes calls whose callee is the `require` identifier and
 * which have exactly one argument.
 *
 * @param node - Call expression to inspect.
 *
 * @returns Whether the call has the recognized `require` shape.
 *
 */
function isRequireCall(node: TSESTree.CallExpression): boolean {
  return (
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === "require" &&
    node.arguments.length === 1
  );
}

/**
 * Reads a string module specifier from an optional syntax node.
 *
 * @remarks
 *
 * Missing nodes and non-string literals return `null` rather than producing a
 * diagnostic candidate.
 *
 * @param node - Optional syntax node containing a module specifier.
 *
 * @returns The string value, or `null` when it is unavailable.
 *
 */
function getLiteralSpecifier(
  node: TSESTree.Node | null | undefined,
): string | null {
  const hasNode = node !== null && node !== undefined;
  if (!hasNode) {
    return null;
  }

  const hasStringValue = isStringLiteral(node);
  if (!hasStringValue) {
    return null;
  }

  return node.value;
}

/**
 * Extracts a module specifier from syntax not covered by
 * `no-restricted-imports`.
 *
 * @remarks
 *
 * Dynamic imports, TypeScript import types, and one-argument `require` calls
 * are recognized; static imports and exports remain the responsibility of
 * ESLint's core `no-restricted-imports` rule.
 *
 * @param node - Syntax node to inspect.
 *
 * @returns The literal module specifier, or `null` when unsupported.
 *
 */
function getSpecifier(node: TSESTree.Node): string | null {
  const isDynamicImport = node.type === AST_NODE_TYPES.ImportExpression;
  if (isDynamicImport) {
    return getLiteralSpecifier(node.source);
  }

  const isTypeImport = node.type === AST_NODE_TYPES.TSImportType;
  if (isTypeImport) {
    return node.source.value;
  }

  const isCallExpression = node.type === AST_NODE_TYPES.CallExpression;
  if (isCallExpression) {
    const isRequire = isRequireCall(node);
    if (!isRequire) {
      return null;
    }

    return getLiteralSpecifier(node.arguments[0]);
  }

  return null;
}

/**
 * ESLint rule requiring aliased or public-package imports.
 *
 * @remarks
 *
 * It supplements ESLint's core `no-restricted-imports` rule for dynamic,
 * type-only, and CommonJS import forms without changing source code.
 *
 * @example
 *
 * Configure `"nexsignvault/no-relative-imports": "error"` in an ESLint rule set.
 */
export const noRelativeImportsRule = createRule({
  name: "no-relative-imports",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject relative dynamic, type-only, and CommonJS imports not covered by no-restricted-imports.",
    },
    schema: [],
    messages: {
      relativeImport:
        "Relative imports are forbidden. Use the local @/ alias or a public @nexsignvault/* package export.",
    },
    defaultOptions: [],
  },
  /**
   * Builds visitors that report recognized relative module specifiers.
   *
   * @remarks
   *
   * Reporting is limited to supported import/export syntax and literal
   * `require` calls.
   *
   * @param context - ESLint context used to report matching nodes.
   *
   * @returns A visitor map for relevant syntax node types.
   *
   */
  create(context) {
    /**
     * Reports a node when its extracted module specifier is relative.
     *
     * @remarks
     *
     * Nodes without a supported literal specifier are ignored.
     *
     * @param node - Import-related syntax node to inspect.
     *
     * @returns Nothing; a diagnostic is emitted for a relative specifier.
     *
     * @sideEffects Adds an ESLint diagnostic through the rule context.
     *
     */
    function reportRelativeSpecifier(node: TSESTree.Node): void {
      const specifier = getSpecifier(node);
      const isRelative = isRelativeSpecifier(specifier);
      if (isRelative) {
        context.report({ node, messageId: "relativeImport" });
      }
    }

    return {
      [AST_NODE_TYPES.ImportExpression]: reportRelativeSpecifier,
      [AST_NODE_TYPES.TSImportType]: reportRelativeSpecifier,
      [AST_NODE_TYPES.CallExpression]: reportRelativeSpecifier,
    };
  },
});
