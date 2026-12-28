import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

/**
 * Function-like AST nodes whose bodies may contain nested return statements.
 *
 * @remarks
 * Return analysis skips nested functions so their values do not affect the
 * enclosing declaration.
 *
 */
const functionNodeTypes = new Set<string>([
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.TSDeclareFunction,
  AST_NODE_TYPES.TSMethodSignature,
]);

/**
 * Reads a declared return annotation from a supported function context.
 *
 * @remarks
 * Method definitions store their type annotation on the wrapped function.
 *
 * @param node - Function-like declaration to inspect.
 *
 * @returns The return annotation, or `undefined` when it is absent.
 *
 */
function getDeclaredReturnType(
  node: TSESTree.Node,
): TSESTree.TSTypeAnnotation | undefined {
  const isMethodDefinition = node.type === AST_NODE_TYPES.MethodDefinition;

  if (isMethodDefinition) {
    return node.value.returnType;
  }

  const supportsReturnType =
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression ||
    node.type === AST_NODE_TYPES.TSDeclareFunction ||
    node.type === AST_NODE_TYPES.TSMethodSignature;

  if (!supportsReturnType) {
    return undefined;
  }

  return node.returnType;
}

/**
 * Determines whether a declaration explicitly has a `void` return type.
 *
 * @remarks
 * Explicit type syntax takes precedence over syntactic body inference.
 *
 * @param node - Function-like declaration to inspect.
 *
 * @returns Whether its TypeScript return annotation is exactly `void`.
 *
 */
function hasExplicitVoidReturnType(node: TSESTree.Node): boolean {
  const returnType = getDeclaredReturnType(node);
  const hasReturnType = returnType !== undefined;

  if (!hasReturnType) {
    return false;
  }

  return returnType.typeAnnotation.type === AST_NODE_TYPES.TSVoidKeyword;
}

/**
 * Identifies an async or generator function whose result is not plain void.
 *
 * @remarks
 * Method definitions expose these flags through their function value.
 *
 * @param node - Function-like declaration to inspect.
 *
 * @returns Whether the function is asynchronous or a generator.
 *
 */
function isAsyncOrGenerator(node: TSESTree.Node): boolean {
  const isMethodDefinition = node.type === AST_NODE_TYPES.MethodDefinition;

  if (isMethodDefinition) {
    return node.value.async || node.value.generator;
  }

  const supportsAsyncFlags =
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression;

  if (!supportsAsyncFlags) {
    return false;
  }

  return node.async || node.generator;
}

/**
 * Reads an implementation body from a function that can contain one.
 *
 * @remarks
 * Function signatures without implementations return `undefined`.
 *
 * @param node - Function-like declaration to inspect.
 *
 * @returns The implementation body, or `undefined` when no body exists.
 *
 */
function getFunctionBody(node: TSESTree.Node): TSESTree.Node | undefined {
  const isMethodDefinition = node.type === AST_NODE_TYPES.MethodDefinition;

  if (isMethodDefinition) {
    const body = node.value.body;
    const hasBody = body !== null;

    if (!hasBody) {
      return undefined;
    }

    return body;
  }

  const supportsBody =
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression;

  if (!supportsBody) {
    return undefined;
  }

  return node.body;
}

/**
 * Checks whether a value contains an ESTree node.
 *
 * @remarks
 * The recursive return analysis ignores non-node metadata such as locations.
 *
 * @param value - Candidate child value from an AST node.
 *
 * @returns Whether the value has the shape of an ESTree node.
 *
 */
function isAstNode(value: unknown): value is TSESTree.Node {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string"
  );
}

/**
 * Detects a return statement that returns a value in the current function.
 *
 * @remarks
 * Nested functions are not traversed because their return values do not affect
 * the enclosing function.
 *
 * @param node - AST node within the function body.
 *
 * @param rootFunction - Function whose return statements are being checked.
 *
 * @returns Whether a non-empty return statement belongs to the root function.
 *
 */
function hasValueReturn(
  node: TSESTree.Node,
  rootFunction: TSESTree.Node,
): boolean {
  const isNestedFunction =
    node !== rootFunction && functionNodeTypes.has(node.type);

  if (isNestedFunction) {
    return false;
  }

  const hasReturnValue =
    node.type === AST_NODE_TYPES.ReturnStatement && node.argument !== null;

  if (hasReturnValue) {
    return true;
  }

  return Object.entries(node).some(([key, child]) => {
    const isParentProperty = key === "parent";

    if (isParentProperty) {
      return false;
    }

    const isChildArray = Array.isArray(child);

    if (isChildArray) {
      return child.some(
        (item) => isAstNode(item) && hasValueReturn(item, rootFunction),
      );
    }

    return isAstNode(child) && hasValueReturn(child, rootFunction);
  });
}

/**
 * Determines whether a function has no value-returning path.
 *
 * @remarks
 * Async and generator functions are excluded because their result is not
 * represented by a plain `void` return type.
 *
 * @param node - Function-like declaration being inspected.
 *
 * @returns Whether its implementation is compatible with a `void` return.
 *
 */
export function hasVoidReturnBehavior(node: TSESTree.Node): boolean {
  const hasExplicitVoidType = hasExplicitVoidReturnType(node);

  if (hasExplicitVoidType) {
    return true;
  }

  const body = getFunctionBody(node);
  const hasFunctionBody = body !== undefined;

  if (!hasFunctionBody) {
    return false;
  }

  const isAsyncFunction = isAsyncOrGenerator(node);

  if (isAsyncFunction) {
    return false;
  }

  const isBlockBody = body.type === AST_NODE_TYPES.BlockStatement;

  if (!isBlockBody) {
    return false;
  }

  return !hasValueReturn(body, node);
}
