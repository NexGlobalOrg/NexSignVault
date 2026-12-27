import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

/**
 * Node kinds whose declarations expose a stable identifier.
 *
 * @remarks
 * The set lets type guards narrow named declarations without exhaustive
 * switches over every ESTree node kind.
 *
 */
const namedDeclarationNodeTypes = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ClassDeclaration,
  AST_NODE_TYPES.ClassExpression,
  AST_NODE_TYPES.TSInterfaceDeclaration,
  AST_NODE_TYPES.TSTypeAliasDeclaration,
  AST_NODE_TYPES.TSEnumDeclaration,
]);
/**
 * Node kinds that hold function values assigned to variable declarations.
 *
 * @remarks
 * Their documentation attaches to the containing variable declaration.
 *
 */
const functionValueNodeTypes = new Set<string>([
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.FunctionExpression,
]);
/**
 * Member node kinds whose key names documented declarations.
 *
 * @remarks
 * Property and method signatures share the same repetition comparison.
 *
 */
const memberDeclarationNodeTypes = new Set<string>([
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.TSPropertySignature,
  AST_NODE_TYPES.TSMethodSignature,
]);

/**
 * Narrows a node to a declaration carrying a stable identifier.
 *
 * @remarks
 * Function and class expressions may be anonymous, which callers handle by
 * returning null from their identifier lookup.
 *
 * @param node - AST node to classify.
 *
 * @returns Whether the node kind exposes an identifier property.
 *
 */
function isNamedDeclarationNode(
  node: TSESTree.Node,
): node is
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ClassDeclaration
  | TSESTree.ClassExpression
  | TSESTree.TSInterfaceDeclaration
  | TSESTree.TSTypeAliasDeclaration
  | TSESTree.TSEnumDeclaration {
  return namedDeclarationNodeTypes.has(node.type);
}

/**
 * Narrows a node to an arrow or function expression.
 *
 * @param node - AST node to classify.
 *
 * @remarks
 * Function value nodes carry their documentation through a containing
 * variable declaration.
 *
 * @returns Whether the node is a function value expression.
 *
 */
function isFunctionValueNode(
  node: TSESTree.Node,
): node is TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression {
  return functionValueNodeTypes.has(node.type);
}

/**
 * Narrows a node to a property or method declaration with a key.
 *
 * @param node - AST node to classify.
 *
 * @remarks
 * Member declarations expose a key that can be compared with summary prose.
 *
 * @returns Whether the node is a member declaration with a key name.
 *
 */
function isMemberDeclarationNode(
  node: TSESTree.Node,
): node is
  | TSESTree.PropertyDefinition
  | TSESTree.MethodDefinition
  | TSESTree.TSPropertySignature
  | TSESTree.TSMethodSignature {
  return memberDeclarationNodeTypes.has(node.type);
}

/**
 * Reads a member key name when it is statically identifiable.
 *
 * @remarks
 * String literal keys are accepted because quoted or generated members still
 * carry a stable declaration name for repetition checks.
 *
 * @param key - Member key node from a property or method signature.
 *
 * @returns The member name, or null for computed or unsupported keys.
 *
 */
function getMemberName(key: TSESTree.Node): string | null {
  const isIdentifier = key.type === AST_NODE_TYPES.Identifier;
  if (isIdentifier) {
    return key.name;
  }
  const isLiteral = key.type === AST_NODE_TYPES.Literal;
  if (!isLiteral) {
    return null;
  }
  const hasStringValue = typeof key.value === "string";
  return hasStringValue ? key.value : null;
}

/**
 * Reads the identifier of the first declarator in a variable declaration.
 *
 * @remarks
 * Destructuring declarations do not expose one stable identifier and return
 * null so repetition comparison is skipped.
 *
 * @param node - Variable declaration being inspected.
 *
 * @returns Declared identifier name, or null for unsupported binding patterns.
 *
 */
function getVariableDeclarationName(
  node: TSESTree.VariableDeclaration,
): string | null {
  const firstDeclaration = node.declarations.at(0);
  const hasFirstDeclaration = firstDeclaration !== undefined;
  if (!hasFirstDeclaration) {
    return null;
  }
  const declaredId = firstDeclaration.id;
  const hasIdentifier = declaredId.type === AST_NODE_TYPES.Identifier;
  return hasIdentifier ? declaredId.name : null;
}

/**
 * Resolves the variable or function identifier for a function-valued node.
 *
 * @remarks
 * Documentation for a function expression attaches to its containing variable
 * declaration, so the declared variable name is preferred over an inner name.
 *
 * @param node - Arrow or function expression being inspected.
 *
 * @returns Variable or function expression name, or null when unavailable.
 *
 */
function getFunctionValueName(
  node: TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression,
): string | null {
  const parentNode = node.parent;
  const hasVariableParent =
    parentNode.type === AST_NODE_TYPES.VariableDeclarator;
  if (hasVariableParent) {
    const declaredId = parentNode.id;
    const hasIdentifier = declaredId.type === AST_NODE_TYPES.Identifier;
    return hasIdentifier ? declaredId.name : null;
  }
  const isFunctionExpression = node.type === AST_NODE_TYPES.FunctionExpression;
  if (!isFunctionExpression) {
    return null;
  }
  return node.id?.name ?? null;
}

/**
 * Resolves the name attached to a named function, class, or type declaration.
 *
 * @remarks
 * Anonymous expressions return null because no stable name is available for
 * comparison.
 *
 * @param node - Named declaration currently being inspected.
 *
 * @returns Identifier name, or null for anonymous declarations.
 *
 */
function getNamedDeclarationName(
  node:
    | TSESTree.FunctionDeclaration
    | TSESTree.FunctionExpression
    | TSESTree.ClassDeclaration
    | TSESTree.ClassExpression
    | TSESTree.TSInterfaceDeclaration
    | TSESTree.TSTypeAliasDeclaration
    | TSESTree.TSEnumDeclaration,
): string | null {
  return node.id?.name ?? null;
}

/**
 * Resolves a stable declaration name for documentation repetition checks.
 *
 * @remarks
 * The helper covers variables, functions, classes, interfaces, type aliases,
 * enums, properties, and methods. Unsupported anonymous or destructured nodes
 * return null and skip name comparison.
 *
 * @param node - Declaration or function node currently being inspected.
 *
 * @returns Stable declaration name, or null when one cannot be resolved.
 *
 */
export function getDocumentationDeclarationName(
  node: TSESTree.Node,
): string | null {
  const isVariableDeclaration =
    node.type === AST_NODE_TYPES.VariableDeclaration;
  if (isVariableDeclaration) {
    return getVariableDeclarationName(node);
  }
  const isFunctionValue = isFunctionValueNode(node);
  if (isFunctionValue) {
    return getFunctionValueName(node);
  }
  const isMemberDeclaration = isMemberDeclarationNode(node);
  if (isMemberDeclaration) {
    return getMemberName(node.key);
  }
  const isNamedNode = isNamedDeclarationNode(node);
  return isNamedNode ? getNamedDeclarationName(node) : null;
}
