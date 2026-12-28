import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

/**
 * Receives one source node and its statically known module specifier.
 *
 * @remarks
 * A `null` module name denotes a dynamic import expression that cannot be
 * classified without evaluating application code.
 *
 */
type ModuleReporter = (node: TSESTree.Node, moduleName: string | null) => void;

/**
 * Reads a literal module specifier without evaluating dynamic expressions.
 *
 * @remarks
 * Static string literals and expression-free templates are both supported.
 *
 * @param node - Expression that may contain a static module name.
 *
 * @returns The literal module name, or `null` when it is computed.
 *
 */
function getStringModuleName(node: TSESTree.Expression): string | null {
  const isLiteralNode = node.type === AST_NODE_TYPES.Literal;

  if (isLiteralNode) {
    const isStringLiteral = typeof node.value === "string";

    if (!isStringLiteral) {
      return null;
    }

    return node.value;
  }

  const isStaticTemplate =
    node.type === AST_NODE_TYPES.TemplateLiteral &&
    node.expressions.length === 0;

  if (!isStaticTemplate) {
    return null;
  }

  return node.quasis[0]?.value.cooked ?? null;
}

/**
 * Creates visitors for static ES module and CommonJS import forms.
 *
 * @remarks
 * Rules share this traversal so each can apply its own package policy without
 * diverging on which module-loading syntax it recognizes.
 *
 * @param reportModule - Rule-specific handler for a node and module name.
 *
 * @returns ESLint visitors for imports, re-exports, dynamic imports, and require.
 *
 */
export function createModuleImportVisitors(reportModule: ModuleReporter) {
  return {
    ["ImportDeclaration"](node: TSESTree.ImportDeclaration) {
      reportModule(node.source, node.source.value);
    },
    ["ExportAllDeclaration"](node: TSESTree.ExportAllDeclaration) {
      reportModule(node.source, node.source.value);
    },
    ["ExportNamedDeclaration"](node: TSESTree.ExportNamedDeclaration) {
      const hasReExportSource = node.source !== null;

      if (hasReExportSource) {
        reportModule(node.source, node.source.value);
      }
    },
    ["ImportExpression"](node: TSESTree.ImportExpression) {
      reportModule(node.source, getStringModuleName(node.source));
    },
    ["CallExpression"](node: TSESTree.CallExpression) {
      const moduleArgument = node.arguments[0];
      const isRequireCall =
        node.callee.type === AST_NODE_TYPES.Identifier &&
        node.callee.name === "require";
      const isStaticRequireArgument =
        moduleArgument !== undefined &&
        moduleArgument.type !== AST_NODE_TYPES.SpreadElement;
      const hasClassifiableRequire = isRequireCall && isStaticRequireArgument;

      if (hasClassifiableRequire) {
        reportModule(moduleArgument, getStringModuleName(moduleArgument));
      }
    },
  };
}
