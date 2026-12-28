import { AST_NODE_TYPES, AST_TOKEN_TYPES } from "@typescript-eslint/utils";

import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

/**
 * Parsed type annotation associated with a JSDoc block tag.
 *
 * @remarks
 * An empty type expression remains distinguishable from a tag without a type.
 *
 */
export interface ParsedTag {
  /**
   * Identifier used to classify the parsed block tag.
   *
   * @remarks
   *
   * The normalized tag name distinguishes parameter and return tags.
   *
   */
  tagName: string;
  /**
   * Optional type expression declared directly after the block tag.
   *
   * @remarks
   *
   * An absent value distinguishes tags without a type annotation.
   *
   */
  typeExpression?: string;
}

/**
 * Removes the decorative JSDoc prefix from one comment line.
 *
 * @remarks
 * Parsing occurs only after ESLint associates an actual JSDoc comment with a
 * function-like declaration.
 *
 * @param line - Raw content from a block-comment line.
 *
 * @returns The trimmed line without its leading asterisk.
 *
 */
function normalizeCommentLine(line: string): string {
  return line.replace(/^\s*\*?\s*/, "").trim();
}

/**
 * Resolves the declaration that owns a function value's leading comment.
 *
 * @remarks
 * Named arrow and function expressions use their containing variable
 * declaration as the comment target.
 *
 * @param node - Function-like declaration being inspected.
 *
 * @returns The owning variable declaration or the original node.
 *
 */
function getFunctionCommentTarget(node: TSESTree.Node): TSESTree.Node {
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
 * Resolves export wrappers before finding a function's leading comment.
 *
 * @remarks
 * Exported declarations may own their JSDoc comment on the export statement
 * rather than on the inner function node.
 *
 * @param node - Function-like declaration currently being inspected.
 *
 * @returns The AST node immediately following its leading JSDoc.
 *
 */
function getDocumentationTarget(node: TSESTree.Node): TSESTree.Node {
  const functionCommentTarget = getFunctionCommentTarget(node);
  const parent = functionCommentTarget.parent;
  const hasParent = parent !== undefined;

  if (!hasParent) {
    return functionCommentTarget;
  }

  const isExportWrapper =
    parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    parent.type === AST_NODE_TYPES.ExportDefaultDeclaration;

  return isExportWrapper ? parent : functionCommentTarget;
}

/**
 * Finds the adjacent JSDoc block associated with a declaration.
 *
 * @remarks
 * Non-JSDoc comments and comments separated from the declaration by code are
 * ignored.
 *
 * @param sourceCode - ESLint source view used to inspect leading comments.
 *
 * @param node - Declaration whose documentation is being located.
 *
 * @returns The attached JSDoc comment, or `undefined` when absent.
 *
 */
export function getDeclarationDocumentation(
  sourceCode: TSESLint.SourceCode,
  node: TSESTree.Node,
): TSESTree.Comment | undefined {
  const targetNode = getDocumentationTarget(node);
  const precedingComments = sourceCode.getCommentsBefore(targetNode);
  const previousComment = precedingComments.at(-1);
  const hasPreviousComment = previousComment !== undefined;

  if (!hasPreviousComment) {
    return undefined;
  }

  const isJSDocComment =
    previousComment.type === AST_TOKEN_TYPES.Block &&
    previousComment.value.startsWith("*");

  if (!isJSDocComment) {
    return undefined;
  }

  const commentEnd = previousComment.range[1];
  const declarationStart = targetNode.range[0];
  const interveningText = sourceCode.text.slice(commentEnd, declarationStart);
  const isAdjacent = interveningText.trim().length === 0;

  return isAdjacent ? previousComment : undefined;
}

/**
 * Parses one normalized JSDoc block-tag line.
 *
 * @remarks
 * Lines that are prose or do not declare a block tag are ignored.
 *
 * @param line - Normalized comment line to parse.
 *
 * @returns Parsed tag information, or `undefined` for non-tag lines.
 *
 */
function parseJSDocTagLine(line: string): ParsedTag | undefined {
  const isTagLine = line.startsWith("@");

  if (!isTagLine) {
    return undefined;
  }

  let tagEnd = 1;

  while (tagEnd < line.length && /[A-Za-z]/.test(line[tagEnd] ?? "")) {
    tagEnd += 1;
  }

  const tagName = line.slice(1, tagEnd);
  const tagBody = line.slice(tagEnd).trimStart();
  const hasTypeExpression = tagBody.startsWith("{");

  if (!hasTypeExpression) {
    return { tagName };
  }

  const typeEnd = findTypeExpressionEnd(tagBody);
  const hasTypeEnd = typeEnd !== undefined;
  const typeExpression = hasTypeEnd ? tagBody.slice(1, typeEnd).trim() : "";

  return { tagName, typeExpression };
}

/**
 * Finds the matching closing brace for a leading JSDoc type expression.
 *
 * @remarks
 * Nested braces are tracked so function and object type expressions remain
 * parseable.
 *
 * @param tagBody - Tag content beginning with an opening brace.
 *
 * @returns The matching closing-brace index, or `undefined` if malformed.
 *
 */
function findTypeExpressionEnd(tagBody: string): number | undefined {
  let depth = 0;

  for (let index = 0; index < tagBody.length; index += 1) {
    const character = tagBody[index];

    const isOpeningBrace = character === "{";

    if (isOpeningBrace) {
      depth += 1;
    } else {
      const isClosingBrace = character === "}";

      if (!isClosingBrace) {
        continue;
      }

      depth -= 1;
      const isTypeExpressionClosed = depth === 0;

      if (isTypeExpressionClosed) {
        return index;
      }
    }
  }

  return undefined;
}

/**
 * Extracts block tags and their leading type expressions from a JSDoc block.
 *
 * @remarks
 * Tag parsing is limited to actual JSDoc comments and recognizes only block
 * tags at the start of normalized lines.
 *
 * @param comment - Attached JSDoc comment whose tags should be parsed.
 *
 * @returns Parsed tag names and any leading brace-delimited type expression.
 *
 */
export function parseJSDocTags(comment: TSESTree.Comment): ParsedTag[] {
  const tags: ParsedTag[] = [];

  for (const rawLine of comment.value.split(/\r?\n/)) {
    const line = normalizeCommentLine(rawLine);
    const parsedTag = parseJSDocTagLine(line);
    const hasParsedTag = parsedTag !== undefined;

    if (hasParsedTag) {
      tags.push(parsedTag);
    }
  }

  return tags;
}
