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
 * Native and Nex UI controls that must not rely on browser title popovers.
 *
 * @remarks
 * These controls expose labels and accessible descriptions directly; a
 * `title` attribute adds browser-managed UI that cannot be localized or styled.
 *
 */
const interactiveElements = new Set([
  "a",
  "button",
  "Button",
  "Checkbox",
  "CheckboxGroup",
  "IconButton",
  "input",
  "Link",
  "RadioGroup",
  "select",
  "Select",
  "Switch",
  "TextInput",
  "textarea",
]);

/**
 * Public Nex UI control exports whose aliases remain interactive targets.
 *
 * @remarks
 * These names are matched only on imports from the package's public entry.
 *
 */
const nexUiControlNames = new Set([
  "Button",
  "Checkbox",
  "CheckboxGroup",
  "IconButton",
  "RadioGroup",
  "Select",
  "Switch",
  "TextInput",
]);

/**
 * Reads a component name when JSX uses a simple identifier tag.
 *
 * @remarks
 * Member and namespaced component expressions are not classified as controls.
 *
 * @param node - JSX tag expression to inspect.
 *
 * @returns The identifier name, or `null` for compound tag expressions.
 *
 */
function getSimpleElementName(
  node: TSESTree.JSXTagNameExpression,
): string | null {
  const isIdentifierElement = node.type === AST_NODE_TYPES.JSXIdentifier;

  if (isIdentifierElement) {
    return node.name;
  }

  return null;
}

/**
 * Determines whether a JSX tag names an interactive native or Nex UI control.
 *
 * @remarks
 * Named and namespace imports from the public Nex UI entry are tracked so a
 * local import alias cannot bypass the title-tooltip policy.
 *
 * @param node - JSX tag name to classify.
 *
 * @param importedControlAliases - Local names of imported Nex UI controls.
 *
 * @param namespaceAliases - Local names of Nex UI namespace imports.
 *
 * @returns Whether the tag represents an interactive control.
 *
 */
function isInteractiveElement(
  node: TSESTree.JSXTagNameExpression,
  importedControlAliases: ReadonlySet<string>,
  namespaceAliases: ReadonlySet<string>,
): boolean {
  const simpleElementName = getSimpleElementName(node);

  if (simpleElementName !== null) {
    const isKnownInteractiveElement =
      interactiveElements.has(simpleElementName);

    if (isKnownInteractiveElement) {
      return true;
    }

    return importedControlAliases.has(simpleElementName);
  }

  const isMemberExpression = node.type === AST_NODE_TYPES.JSXMemberExpression;

  if (!isMemberExpression) {
    return false;
  }

  const namespaceName = getSimpleElementName(node.object);
  const controlName = getSimpleElementName(node.property);
  const isKnownNamespace =
    namespaceName !== null && namespaceAliases.has(namespaceName);

  if (!isKnownNamespace) {
    return false;
  }

  if (controlName === null) {
    return false;
  }

  return nexUiControlNames.has(controlName);
}

/**
 * Reads the public name of an imported component.
 *
 * @remarks
 * Identifier and string-named exports are supported without resolving modules.
 *
 * @param node - Imported identifier or string literal.
 *
 * @returns The exported component name.
 *
 */
function getImportedName(node: TSESTree.ImportSpecifier["imported"]): string {
  const isIdentifierImport = node.type === AST_NODE_TYPES.Identifier;

  if (isIdentifierImport) {
    return node.name;
  }

  return node.value;
}

/**
 * Collects public Nex UI control names used by the current source file.
 *
 * @remarks
 * Only named and namespace imports from the supported package entry are tracked.
 *
 * @param node - Import declaration to inspect.
 *
 * @param importedControlAliases - Mutable set of named local aliases.
 *
 * @param namespaceAliases - Mutable set of namespace local aliases.
 *
 * @returns No value; updates the supplied alias sets.
 *
 */
function collectNexUiAliases(
  node: TSESTree.ImportDeclaration,
  importedControlAliases: Set<string>,
  namespaceAliases: Set<string>,
): void {
  const isNexUiPublicImport = node.source.value === "@nex-ui/react";

  if (!isNexUiPublicImport) {
    return;
  }

  for (const specifier of node.specifiers) {
    const isNamespaceImport =
      specifier.type === AST_NODE_TYPES.ImportNamespaceSpecifier;

    if (isNamespaceImport) {
      namespaceAliases.add(specifier.local.name);
      continue;
    }

    const isNamedImport = specifier.type === AST_NODE_TYPES.ImportSpecifier;

    if (!isNamedImport) {
      continue;
    }

    const importedName = getImportedName(specifier.imported);
    const isInteractiveNexUiControl = nexUiControlNames.has(importedName);

    if (isInteractiveNexUiControl) {
      importedControlAliases.add(specifier.local.name);
    }
  }
}

/**
 * Checks whether an opening element sets a browser tooltip title.
 *
 * @remarks
 * JSX spreads and namespaced attributes are not interpreted as title props.
 *
 * @param node - JSX opening element whose attributes are inspected.
 *
 * @returns Whether a direct `title` attribute is present.
 *
 */
function hasTitleAttribute(node: TSESTree.JSXOpeningElement): boolean {
  return node.attributes.some((attribute) => {
    const isJsxAttribute = attribute.type === AST_NODE_TYPES.JSXAttribute;

    if (!isJsxAttribute) {
      return false;
    }

    const isSimpleAttributeName =
      attribute.name.type === AST_NODE_TYPES.JSXIdentifier;

    if (!isSimpleAttributeName) {
      return false;
    }

    return attribute.name.name === "title";
  });
}

/**
 * Rejects title-based browser tooltips on interactive application controls.
 *
 * @remarks
 * Dialog headings and descriptive content retain their semantic `title` props;
 * only controls with a native or Nex UI interactive role are restricted.
 *
 */
export const noNativeTitleTooltipsRule = createRule({
  name: "no-native-title-tooltips",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require application-owned accessible descriptions instead of browser title tooltips on controls.",
    },
    messages: {
      forbidden:
        "Do not use the native title tooltip on interactive controls; provide an accessible label or description.",
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    const importedControlAliases = new Set<string>();
    const namespaceAliases = new Set<string>();

    return {
      ["ImportDeclaration"](node) {
        collectNexUiAliases(node, importedControlAliases, namespaceAliases);
      },
      ["JSXOpeningElement"](node) {
        const isInteractiveTitleTarget = isInteractiveElement(
          node.name,
          importedControlAliases,
          namespaceAliases,
        );
        const hasInteractiveTitleTooltip =
          isInteractiveTitleTarget && hasTitleAttribute(node);

        if (hasInteractiveTitleTooltip) {
          context.report({
            node,
            messageId: "forbidden",
          });
        }
      },
    };
  },
});
