import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

/**
 * ESLint report context for unauthorized native-control diagnostics.
 *
 * @remarks
 * The rule has one message identifier and accepts no user configuration.
 *
 */
type NativeControlRuleContext = TSESLint.RuleContext<"unauthorized", never[]>;

/**
 * Per-file state accumulated while ESLint visits native-control syntax.
 *
 * @remarks
 * Import bindings and literal aliases are scoped to one file; the context
 * reports any matched use of those bindings.
 *
 */
interface NativeControlRuleState {
  /**
   * ESLint context used to report ownership violations.
   *
   * @remarks
   * The context is shared by all syntax listeners for the current file.
   *
   */
  readonly context: NativeControlRuleContext;

  /**
   * Local names imported as React's `createElement`.
   *
   * @remarks
   * The set is populated as React imports are visited.
   *
   */
  readonly createElementNames: Set<string>;

  /**
   * Local default or namespace imports from React.
   *
   * @remarks
   * These names qualify member calls to `createElement`.
   *
   */
  readonly reactNamespaces: Set<string>;

  /**
   * Local identifiers initialized to static native tag strings.
   *
   * @remarks
   * The mapping resolves aliases in JSX and `createElement` calls.
   *
   */
  readonly stringAliases: Map<string, string>;
}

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
 * Interactive native elements owned by the independent Nex UI package.
 *
 * @remarks
 * These tags contain browser-provided interaction or control visuals that
 * application components must obtain through the public design-system API.
 *
 */
const nativeControlNames = new Set([
  "button",
  "input",
  "select",
  "option",
  "optgroup",
  "textarea",
  "datalist",
  "details",
  "summary",
  "dialog",
  "progress",
  "meter",
  "output",
]);

/**
 * Extracts a native tag name from JSX or a React element factory argument.
 *
 * @remarks
 * Only literal strings and previously recorded local aliases can be resolved.
 *
 * @param node - Candidate syntax node.
 *
 * @returns The native tag string, or `null` for other syntax.
 *
 */
function getStringLiteral(node: TSESTree.Node | undefined): string | null {
  const isStringLiteral =
    node?.type === AST_NODE_TYPES.Literal && typeof node.value === "string";

  if (isStringLiteral) {
    return node.value;
  }

  return null;
}

/**
 * Resolves the local identifier from a variable binding pattern.
 *
 * @remarks
 * Destructured bindings do not name a single statically traceable tag alias.
 *
 * @param binding - Variable binding to inspect.
 *
 * @returns The identifier name, or `null` for destructuring patterns.
 *
 */
function getIdentifierName(binding: TSESTree.BindingName): string | null {
  switch (binding.type) {
    case AST_NODE_TYPES.Identifier:
      return binding.name;
    case AST_NODE_TYPES.ArrayPattern:
    case AST_NODE_TYPES.ObjectPattern:
      return null;
  }
}

/**
 * Checks whether a call uses an imported or namespace React element factory.
 *
 * @remarks
 * Import bindings are collected from the current file before matching calls.
 *
 * @param node - Call expression to inspect.
 *
 * @param createElementNames - Local names imported as `createElement`.
 *
 * @param reactNamespaces - Local names for React namespace imports.
 *
 * @returns Whether the call is a recognized React element factory.
 *
 */
function isCreateElementCall(
  node: TSESTree.CallExpression,
  createElementNames: ReadonlySet<string>,
  reactNamespaces: ReadonlySet<string>,
): boolean {
  const isImportedFactory =
    node.callee.type === AST_NODE_TYPES.Identifier &&
    createElementNames.has(node.callee.name);

  if (isImportedFactory) {
    return true;
  }

  return (
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    !node.callee.computed &&
    node.callee.object.type === AST_NODE_TYPES.Identifier &&
    reactNamespaces.has(node.callee.object.name) &&
    node.callee.property.type === AST_NODE_TYPES.Identifier &&
    node.callee.property.name === "createElement"
  );
}

/**
 * Resolves a React element factory's first argument to a native tag.
 *
 * @remarks
 * Dynamic values are ignored; string aliases are resolved only when their
 * declarations use a static literal.
 *
 * @param node - Factory call being inspected.
 *
 * @param state - File-local React imports, aliases, and diagnostic context.
 *
 * @returns Its static or locally aliased native tag, or `null`.
 *
 */
function getFactoryTag(
  node: TSESTree.CallExpression,
  state: NativeControlRuleState,
): string | null {
  const isNotFactoryCall = !isCreateElementCall(
    node,
    state.createElementNames,
    state.reactNamespaces,
  );
  const hasNoArguments = node.arguments.length === 0;
  const isUnresolvableFactoryTag = isNotFactoryCall || hasNoArguments;

  if (isUnresolvableFactoryTag) {
    return null;
  }

  const firstArgument = node.arguments[0];
  const hasFirstArgument = firstArgument !== undefined;

  if (!hasFirstArgument) {
    return null;
  }

  const literalName = getStringLiteral(firstArgument);
  const isLiteralTag = literalName !== null;

  if (isLiteralTag) {
    return literalName;
  }

  const isIdentifierAlias = firstArgument.type === AST_NODE_TYPES.Identifier;
  if (isIdentifierAlias) {
    return state.stringAliases.get(firstArgument.name) ?? null;
  }

  return null;
}

/**
 * Reports an element when its tag belongs to Nex UI's native-control boundary.
 *
 * @remarks
 * The diagnostic points to the JSX element or factory call that owns the
 * browser-provided control behavior.
 *
 * @param node - Source node that creates the element.
 *
 * @param elementName - Resolved intrinsic tag name.
 *
 * @param state - File-local diagnostic context and aliases.
 *
 * @returns No value; matching elements receive an ESLint diagnostic.
 *
 */
function reportNativeElement(
  node: TSESTree.Node,
  elementName: string,
  state: NativeControlRuleState,
): void {
  const isUnauthorizedNativeControl = nativeControlNames.has(elementName);

  if (!isUnauthorizedNativeControl) {
    return;
  }

  state.context.report({
    node,
    messageId: "unauthorized",
    data: { element: elementName },
  });
}

/**
 * Collects React factory bindings from import declarations.
 *
 * @remarks
 * Default and namespace imports identify React namespace calls; named
 * `createElement` imports identify direct factory calls.
 *
 * @param node - Import declaration to inspect.
 *
 * @param state - File-local React import sets updated by this listener.
 *
 * @returns No value; recognized local import names are recorded.
 *
 */
function createImportListener(
  node: TSESTree.ImportDeclaration,
  state: NativeControlRuleState,
): void {
  const isReactImport = node.source.value === "react";

  if (!isReactImport) {
    return;
  }

  for (const specifier of node.specifiers) {
    const isReactNamespaceImport =
      specifier.type === AST_NODE_TYPES.ImportDefaultSpecifier ||
      specifier.type === AST_NODE_TYPES.ImportNamespaceSpecifier;

    if (isReactNamespaceImport) {
      state.reactNamespaces.add(specifier.local.name);
      continue;
    }

    const isCreateElementImport =
      specifier.imported.type === AST_NODE_TYPES.Identifier &&
      specifier.imported.name === "createElement";

    if (isCreateElementImport) {
      state.createElementNames.add(specifier.local.name);
    }
  }
}

/**
 * Records local string literals that alias native intrinsic names.
 *
 * @remarks
 * The mapping lets JSX and React factory calls using a constant identifier
 * receive the same diagnostic as a direct native tag.
 *
 * @param node - Variable declaration to inspect.
 *
 * @param state - File-local literal aliases updated by this listener.
 *
 * @returns No value; a statically recognized alias is stored.
 *
 */
function createVariableListener(
  node: TSESTree.VariableDeclarator,
  state: NativeControlRuleState,
): void {
  const localName = getIdentifierName(node.id);
  const initializerName = getStringLiteral(node.init ?? undefined);
  const hasLocalName = localName !== null;

  if (!hasLocalName) {
    return;
  }

  const hasInitializerName = initializerName !== null;

  if (!hasInitializerName) {
    return;
  }

  const isNativeControlAlias = nativeControlNames.has(initializerName);

  if (isNativeControlAlias) {
    state.stringAliases.set(localName, initializerName);
  }
}

/**
 * Resolves and reports a JSX intrinsic element.
 *
 * @remarks
 * Component identifiers are ignored, while local aliases of native tag names
 * remain subject to the design-system ownership rule.
 *
 * @param node - JSX element being inspected.
 *
 * @param state - File-local aliases and diagnostic context.
 *
 * @returns No value; a resolved native control is reported.
 *
 */
function createJsxElementListener(
  node: TSESTree.JSXElement,
  state: NativeControlRuleState,
): void {
  const jsxName = node.openingElement.name;
  const isJsxIdentifier = jsxName.type === AST_NODE_TYPES.JSXIdentifier;
  const tagName = isJsxIdentifier ? jsxName.name : null;
  const resolvedTagName =
    tagName === null ? null : (state.stringAliases.get(tagName) ?? tagName);
  const hasResolvedTagName = resolvedTagName !== null;

  if (hasResolvedTagName) {
    reportNativeElement(node, resolvedTagName, state);
  }
}

/**
 * Resolves and reports a React element factory call.
 *
 * @remarks
 * Only imported React factories with static native tag arguments are inspected.
 *
 * @param node - Call expression being inspected.
 *
 * @param state - File-local React imports, aliases, and diagnostic context.
 *
 * @returns No value; a resolved native control is reported.
 *
 */
function createCallExpressionListener(
  node: TSESTree.CallExpression,
  state: NativeControlRuleState,
): void {
  const tagName = getFactoryTag(node, state);
  const hasResolvedTagName = tagName !== null;

  if (hasResolvedTagName) {
    reportNativeElement(node, tagName, state);
  }
}

/**
 * Rejects native interactive markup outside the public Nex UI package.
 *
 * @remarks
 * Applications must compose public Nex UI controls rather than implementing
 * browser-owned visual and interaction behavior in feature components.
 *
 * @example
 * Configure `"nexsignvault/no-unauthorized-native-controls": "error"` in
 * the centralized application ESLint configuration.
 */
export const noUnauthorizedNativeControlsRule = createRule({
  name: "no-unauthorized-native-controls",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject native interactive controls in application source in favor of Nex UI.",
    },
    schema: [],
    messages: {
      unauthorized:
        "Replace native <{{element}}> with its canonical Nex UI component; application source must not own native control visuals or behavior.",
    },
    defaultOptions: [],
  },
  create(context) {
    const state: NativeControlRuleState = {
      context,
      createElementNames: new Set<string>(),
      reactNamespaces: new Set<string>(),
      stringAliases: new Map<string, string>(),
    };

    return {
      ["ImportDeclaration"]: (node) => {
        createImportListener(node, state);
      },
      ["VariableDeclarator"]: (node) => {
        createVariableListener(node, state);
      },
      ["JSXElement"]: (node) => {
        createJsxElementListener(node, state);
      },
      ["CallExpression"]: (node) => {
        createCallExpressionListener(node, state);
      },
    };
  },
});
