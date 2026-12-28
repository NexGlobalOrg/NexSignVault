import {
  AST_NODE_TYPES,
  AST_TOKEN_TYPES,
  ESLintUtils,
} from "@typescript-eslint/utils";

import { getDocumentationDeclarationName } from "@/utils/documentation-declaration-name.js";
import {
  hasBlockTag,
  hasMeaningfulSummary,
  hasPlaceholderDocumentation,
  hasTagDescription,
  isMetadataOnlyDocumentation,
  isRepetitiveDocumentationSummary,
} from "@/utils/documentation-text.js";

import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

/**
 * Creates rules with stable links to NexSignVault's custom-rule documentation.
 *
 * @remarks
 * All rules in this package use the same documentation URL convention.
 *
 */
const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://nexsignvault.dev/docs/engineering/custom-eslint-rules#${name}`,
);
/**
 * AST node kinds whose attached documentation has NexSignVault-specific requirements.
 *
 * @remarks
 * The set includes declarations, members, and variable declarations so the
 * custom rule can check remarks and meaningful module-level documentation.
 *
 */
const documentationNodeTypes = [
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.ClassDeclaration,
  AST_NODE_TYPES.ClassExpression,
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.TSEnumDeclaration,
  AST_NODE_TYPES.TSInterfaceDeclaration,
  AST_NODE_TYPES.TSMethodSignature,
  AST_NODE_TYPES.TSPropertySignature,
  AST_NODE_TYPES.TSTypeAliasDeclaration,
  AST_NODE_TYPES.VariableDeclaration,
];
/**
 * Resolves the declaration node for a named function value.
 *
 * @remarks
 * Function expressions inside variable declarators use the containing
 * declaration as the comment target.
 *
 * @param node - Function-like AST node currently being inspected.
 *
 * @returns The containing variable declaration, or the original node.
 *
 */
function getFunctionVariableTarget(node: TSESTree.Node): TSESTree.Node {
  const isFunctionValue =
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    node.type === AST_NODE_TYPES.FunctionExpression;

  if (!isFunctionValue) {
    return node;
  }

  const variableDeclarator = node.parent;
  const hasVariableDeclaratorParent =
    variableDeclarator.type === AST_NODE_TYPES.VariableDeclarator;

  if (!hasVariableDeclaratorParent) {
    return node;
  }

  return variableDeclarator.parent;
}

/**
 * AST node shape used after verifying a parent relationship.
 *
 * @remarks
 * The required parent property lets target resolution safely inspect the
 * enclosing export declaration.
 *
 */
type NodeWithParent = TSESTree.Node & Required<Pick<TSESTree.Node, "parent">>;

/**
 * Narrows an AST node to one that has an established parent.
 *
 * @remarks
 * ESLint may expose a root node without a parent, so callers must check before
 * resolving export wrappers.
 *
 * @param node - AST node whose parent relationship is being checked.
 *
 * @returns Whether the node has an accessible parent.
 *
 */
function hasAstParent(node: TSESTree.Node): node is NodeWithParent {
  return node.parent !== undefined;
}

/**
 * Resolves the AST node that owns a declaration's leading comment.
 *
 * @remarks
 * Named function variables and export wrappers move the comment target away
 * from the declaration node itself.
 *
 * @param node - Declaration whose comment target is being resolved.
 *
 * @returns The node immediately following the declaration's JSDoc comment.
 *
 */
function getDocumentationTarget(node: TSESTree.Node): TSESTree.Node {
  const functionVariableTarget = getFunctionVariableTarget(node);
  const hasParentNode = hasAstParent(functionVariableTarget);

  if (!hasParentNode) {
    return functionVariableTarget;
  }

  const parentNode = functionVariableTarget.parent;
  const hasNamedExportWrapper =
    parentNode.type === AST_NODE_TYPES.ExportNamedDeclaration;
  const hasDefaultExportWrapper =
    parentNode.type === AST_NODE_TYPES.ExportDefaultDeclaration;
  const hasExportWrapper = hasNamedExportWrapper || hasDefaultExportWrapper;

  if (hasExportWrapper) {
    return parentNode;
  }

  return functionVariableTarget;
}

/**
 * Finds a JSDoc block immediately attached to a declaration.
 *
 * @remarks
 * Export wrappers and named function variables are resolved before checking
 * comment adjacency, matching ESLint's comment association.
 *
 * @param sourceCode - ESLint source view used to inspect leading comments.
 *
 * @param node - Declaration whose documentation is being located.
 *
 * @returns The adjacent JSDoc comment, or `undefined` when none exists.
 *
 */
function getDeclarationDocumentation(
  sourceCode: TSESLint.SourceCode,
  node: TSESTree.Node,
) {
  const targetNode = getDocumentationTarget(node);
  const precedingComments = sourceCode.getCommentsBefore(targetNode);
  const previousComment = precedingComments.at(-1);

  const isCommentMissing = previousComment === undefined;

  if (isCommentMissing) {
    return undefined;
  }

  const isBlockComment = previousComment.type === AST_TOKEN_TYPES.Block;

  if (!isBlockComment) {
    return undefined;
  }

  const hasJSDocPrefix = previousComment.value.startsWith("*");

  if (!hasJSDocPrefix) {
    return undefined;
  }

  const commentEnd = previousComment.range[1];
  const declarationStart = targetNode.range[0];
  const interveningText = sourceCode.text.slice(commentEnd, declarationStart);
  const isAdjacent = interveningText.trim().length === 0;

  if (!isAdjacent) {
    return undefined;
  }

  return previousComment;
}

/**
 * Identifies module-scoped variable declarations that require documentation.
 *
 * @remarks
 * Local temporaries are excluded; module-level declarations define shared
 * configuration or package behavior and must be discoverable.
 *
 * @param node - Declaration currently being validated.
 *
 * @returns Whether the declaration is scoped directly to the module.
 *
 */
function isMeaningfulModuleVariable(node: TSESTree.Node): boolean {
  const isVariableDeclaration =
    node.type === AST_NODE_TYPES.VariableDeclaration;

  if (!isVariableDeclaration) {
    return false;
  }

  const parentNode = node.parent;
  const hasNamedExportWrapper =
    parentNode.type === AST_NODE_TYPES.ExportNamedDeclaration;
  const hasDefaultExportWrapper =
    parentNode.type === AST_NODE_TYPES.ExportDefaultDeclaration;

  const hasExportWrapper = hasNamedExportWrapper || hasDefaultExportWrapper;

  if (hasExportWrapper) {
    return parentNode.parent.type === AST_NODE_TYPES.Program;
  }

  return parentNode.type === AST_NODE_TYPES.Program;
}

/**
 * Determines whether a variable declaration is initialized by a function.
 *
 * @remarks
 * Named function values receive their documentation from the function visitor,
 * avoiding duplicate diagnostics for the containing variable declaration.
 *
 * @param node - Declaration currently being validated.
 *
 * @returns Whether any declared variable has a function initializer.
 *
 */
function hasFunctionVariableInitializer(node: TSESTree.Node): boolean {
  const isVariableDeclaration =
    node.type === AST_NODE_TYPES.VariableDeclaration;

  if (!isVariableDeclaration) {
    return false;
  }

  return node.declarations.some((declaration) => {
    const initializer = declaration.init;
    return (
      initializer?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      initializer?.type === AST_NODE_TYPES.FunctionExpression
    );
  });
}

/**
 * ESLint message identifiers emitted by the documentation rule.
 *
 * @remarks
 * Keeping the identifiers in one type aligns all helper contexts with the
 * rule's message catalog.
 *
 */
type DocumentationMessageId =
  | "metadataOnly"
  | "missingDescription"
  | "missingDocumentation"
  | "missingRemarks"
  | "missingRemarksDescription"
  | "placeholder"
  | "repetitive";

/**
 * ESLint context specialized for documentation diagnostics.
 *
 * @remarks
 * The rule accepts no configurable options, so its context uses an empty
 * options tuple.
 *
 */
type DocumentationRuleContext = TSESLint.RuleContext<
  DocumentationMessageId,
  never[]
>;

/**
 * Reports missing, metadata-only, or placeholder declaration summaries.
 *
 * @remarks
 * A placeholder produces its dedicated diagnostic rather than a redundant
 * missing-summary diagnostic.
 *
 * @param context - ESLint context used to report documentation violations.
 *
 * @param node - Declaration whose summary is being validated.
 *
 * @param commentText - JSDoc text attached to the declaration.
 *
 * @returns Whether the summary contains placeholder wording.
 *
 */
function inspectDeclarationSummary(
  context: DocumentationRuleContext,
  node: TSESTree.Node,
  commentText: string,
): boolean {
  const hasPlaceholder = hasPlaceholderDocumentation(commentText);
  const hasSummary = hasMeaningfulSummary(commentText);

  if (hasPlaceholder) {
    return true;
  }

  if (!hasSummary) {
    const isMetadataOnly = isMetadataOnlyDocumentation(commentText);

    context.report({
      node,
      messageId: isMetadataOnly ? "metadataOnly" : "missingDescription",
    });

    return false;
  }

  const declarationName = getDocumentationDeclarationName(node);
  const isRepetitive =
    declarationName !== null &&
    isRepetitiveDocumentationSummary(commentText, declarationName);

  if (isRepetitive) {
    context.report({ node, messageId: "repetitive" });
  }

  return false;
}

/**
 * Reports whether declaration remarks are absent or empty.
 *
 * @remarks
 * Both the presence of the tag and its explanatory prose are required.
 *
 * @param context - ESLint context used to report documentation violations.
 *
 * @param node - Declaration whose remarks are being validated.
 *
 * @param commentText - JSDoc text attached to the declaration.
 *
 * @returns Nothing; remarks violations are reported to ESLint.
 *
 */
function inspectDeclarationRemarks(
  context: DocumentationRuleContext,
  node: TSESTree.Node,
  commentText: string,
): void {
  const hasRemarks = hasBlockTag(commentText, "remarks");

  if (!hasRemarks) {
    context.report({ node, messageId: "missingRemarks" });
    return;
  }

  const hasMeaningfulRemarks = hasTagDescription(commentText, "remarks");

  if (!hasMeaningfulRemarks) {
    context.report({ node, messageId: "missingRemarksDescription" });
  }
}

/**
 * Checks a documented declaration for required remarks and placeholder text.
 *
 * @remarks
 * Presence of the JSDoc block is enforced by eslint-plugin-jsdoc; this rule
 * validates NexSignVault-specific requirements on comments attached to declarations.
 *
 * @param context - ESLint rule context used to inspect and report source nodes.
 *
 * @param node - Declaration currently being validated.
 *
 * @returns Nothing; violations are reported to ESLint.
 *
 */
function inspectDocumentedNode(
  context: DocumentationRuleContext,
  node: TSESTree.Node,
): void {
  const isFunctionVariableDeclaration = hasFunctionVariableInitializer(node);

  if (isFunctionVariableDeclaration) {
    return;
  }

  const documentation = getDeclarationDocumentation(context.sourceCode, node);
  const hasDocumentation = documentation !== undefined;

  if (!hasDocumentation) {
    const requiresDocumentation = isMeaningfulModuleVariable(node);

    if (requiresDocumentation) {
      context.report({ node, messageId: "missingDocumentation" });
    }

    return;
  }

  const hasPlaceholder = inspectDeclarationSummary(
    context,
    node,
    documentation.value,
  );
  inspectDeclarationRemarks(context, node, documentation.value);

  if (hasPlaceholder) {
    context.report({ node, messageId: "placeholder" });
  }
}

/**
 * Requires NexSignVault-specific remarks and rejects placeholder documentation.
 *
 * @remarks
 * Maintained JSDoc rules enforce declaration and return documentation; this
 * rule adds required `@remarks` and rejects exact placeholder lines without
 * attempting to infer semantic accuracy.
 *
 */
export const documentationRemarksRule = createRule({
  name: "documentation-remarks",
  meta: {
    type: "problem",
    defaultOptions: [],
    docs: {
      description:
        "Require remarks and reject placeholder text in declaration documentation.",
    },
    schema: [],
    messages: {
      missingDocumentation:
        "Module-level variables must have meaningful JSDoc/TSDoc documentation.",
      missingDescription:
        "Add a concise summary that explains the declaration before its tags.",
      metadataOnly:
        "Replace metadata-only documentation with a meaningful declaration summary.",
      missingRemarks:
        "Documented declarations must include a meaningful @remarks block.",
      missingRemarksDescription:
        "Explain relevant behavior or constraints in the @remarks block.",
      placeholder:
        "Replace placeholder documentation with an accurate explanation.",
      repetitive:
        "Explain the declaration's responsibility or behavior instead of repeating its name.",
    },
  },
  create(context) {
    /**
     * Validates one AST declaration against NexSignVault documentation requirements.
     *
     * @remarks
     * The visitor delegates comment analysis and reports diagnostics through
     * the current rule context.
     *
     * @param node - Declaration visited by ESLint.
     *
     * @returns Nothing; any documentation violations are reported.
     *
     */
    const inspect = (node: TSESTree.Node) => {
      inspectDocumentedNode(context, node);
    };
    const visitors = Object.fromEntries(
      documentationNodeTypes.map((nodeType) => [nodeType, inspect]),
    );

    return visitors;
  },
});
