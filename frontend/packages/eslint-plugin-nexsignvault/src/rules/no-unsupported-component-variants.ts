import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import {
  getSimpleAttributeName,
  getStaticStringValue,
} from "@/utils/jsx-attributes.js";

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
 * Public Nex UI component prop contracts for static variant-like values.
 *
 * @remarks
 * These lists mirror the public TypeScript unions; the rule provides an
 * actionable lint diagnostic for literal values and aliases without replacing
 * the component contract types.
 *
 */
const componentContracts: ReadonlyMap<
  string,
  Readonly<Record<string, readonly string[]>>
> = new Map<string, Readonly<Record<string, readonly string[]>>>([
  ["Badge", { variant: ["neutral", "success", "warning", "danger", "info"] }],
  [
    "Button",
    {
      size: ["sm", "md", "lg", "icon"],
      variant: ["primary", "secondary", "outline", "ghost", "destructive"],
    },
  ],
  ["FileUpload", { status: ["idle", "uploading", "success", "error"] }],
  [
    "IconButton",
    {
      size: ["sm", "md", "lg", "icon"],
      variant: ["primary", "secondary", "outline", "ghost", "destructive"],
    },
  ],
  ["Toast", { variant: ["neutral", "success", "warning", "danger", "info"] }],
]);

/**
 * Per-file import bindings tracked for Nex UI component classification.
 *
 * @remarks
 * Named aliases map local identifiers to canonical component names, while
 * namespace aliases resolve member expressions such as `Nex.Button`.
 *
 */
interface ComponentImportState {
  /**
   * Local named-import aliases mapped to canonical public component names.
   *
   * @remarks
   * Keys are the local identifiers used in JSX.
   *
   */
  readonly componentAliases: Map<string, string>;
  /**
   * Local identifiers bound to namespace imports from the public package.
   *
   * @remarks
   * These resolve JSX member expressions in the current file.
   *
   */
  readonly namespaceAliases: Set<string>;
}

/**
 * Reads a simple JSX identifier name.
 *
 * @remarks
 * Member expressions and namespaced names are not returned by this helper.
 *
 * @param node - JSX tag expression to inspect.
 *
 * @returns The identifier name, or null for compound expressions.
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
 * Reads the public name of an imported binding.
 *
 * @remarks
 * Identifier and string-named exports are supported without module resolution.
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
 * Resolves a JSX tag to a canonical Nex UI component name.
 *
 * @remarks
 * Only components imported from the public package entry are classified, so
 * application-owned components with similar names are not reported.
 *
 * @param node - JSX tag name to resolve.
 *
 * @param state - File-local import state collected from import declarations.
 *
 * @returns The canonical component name, or null for unknown components.
 *
 */
function getCanonicalComponentName(
  node: TSESTree.JSXTagNameExpression,
  state: ComponentImportState,
): string | null {
  const simpleName = getSimpleElementName(node);

  if (simpleName !== null) {
    const canonicalName = state.componentAliases.get(simpleName);
    return canonicalName ?? null;
  }

  const isMemberExpression = node.type === AST_NODE_TYPES.JSXMemberExpression;

  if (!isMemberExpression) {
    return null;
  }

  const namespaceName = getSimpleElementName(node.object);
  const propertyName = getSimpleElementName(node.property);
  const isKnownNamespace =
    namespaceName !== null && state.namespaceAliases.has(namespaceName);
  const isKnownComponent =
    propertyName !== null && componentContracts.has(propertyName);

  if (!isKnownNamespace) {
    return null;
  }

  if (!isKnownComponent) {
    return null;
  }

  return propertyName;
}

/**
 * Records Nex UI component and namespace imports for later JSX checks.
 *
 * @remarks
 * Imports from other modules and default imports are ignored.
 *
 * @param node - Import declaration to inspect.
 *
 * @param state - Mutable per-file import state.
 *
 * @returns No value; updates the supplied import state.
 *
 */
function collectComponentImports(
  node: TSESTree.ImportDeclaration,
  state: ComponentImportState,
): void {
  const isNexUiPublicImport = node.source.value === "@nex-ui/react";

  if (!isNexUiPublicImport) {
    return;
  }

  for (const specifier of node.specifiers) {
    const isNamespaceImport =
      specifier.type === AST_NODE_TYPES.ImportNamespaceSpecifier;

    if (isNamespaceImport) {
      state.namespaceAliases.add(specifier.local.name);
      continue;
    }

    const isNamedImport = specifier.type === AST_NODE_TYPES.ImportSpecifier;

    if (!isNamedImport) {
      continue;
    }

    const importedName = getImportedName(specifier.imported);
    const hasContract = componentContracts.has(importedName);

    if (hasContract) {
      state.componentAliases.set(specifier.local.name, importedName);
    }
  }
}

/**
 * Unsupported literal attribute value found on a Nex UI component.
 *
 * @remarks
 * The finding carries the attribute name, the written literal, and the allowed
 * values so the diagnostic can explain the supported contract.
 *
 */
interface UnsupportedVariantFinding {
  /**
   * Allowed values declared by the component contract.
   *
   * @remarks
   * Rendered in the diagnostic in contract order.
   *
   */
  readonly allowedValues: readonly string[];
  /**
   * JSX attribute name whose literal value is unsupported.
   *
   * @remarks
   * Always an attribute named in the component contract.
   *
   */
  readonly attributeName: string;
  /**
   * Static string literal written in the attribute.
   *
   * @remarks
   * Dynamic expressions are never represented because they are skipped.
   *
   */
  readonly value: string;
}

/**
 * Builds an unsupported-value finding for one JSX attribute.
 *
 * @remarks
 * Returns null when the attribute is not a contract attribute, carries no
 * static string value, or already matches one of the allowed values.
 *
 * @param attribute - JSX attribute to validate.
 *
 * @param contract - Component contract keyed by allowed attribute name.
 *
 * @returns The finding, or null when the attribute is supported or ignored.
 *
 */
function getAttributeFinding(
  attribute: TSESTree.JSXAttribute,
  contract: Readonly<Record<string, readonly string[]>>,
): UnsupportedVariantFinding | null {
  const attributeName = getSimpleAttributeName(attribute);

  if (attributeName === null) {
    return null;
  }

  const allowedValues = contract[attributeName];
  const hasAllowedValues = allowedValues !== undefined;

  if (!hasAllowedValues) {
    return null;
  }

  const staticValue = getStaticStringValue(attribute.value);

  if (staticValue === null) {
    return null;
  }

  const isSupportedValue = allowedValues.includes(staticValue);

  if (isSupportedValue) {
    return null;
  }

  return { allowedValues, attributeName, value: staticValue };
}

/**
 * Finds unsupported literal values on a component's contract attributes.
 *
 * @remarks
 * Only attributes named in the component contract are checked; spread
 * attributes and dynamic expressions are skipped.
 *
 * @param node - JSX opening element to inspect.
 *
 * @param componentName - Canonical Nex UI component name.
 *
 * @returns Unsupported attribute findings for diagnostics.
 *
 */
function getUnsupportedVariantFindings(
  node: TSESTree.JSXOpeningElement,
  componentName: string,
): readonly UnsupportedVariantFinding[] {
  const contract = componentContracts.get(componentName);
  const hasContract = contract !== undefined;

  if (!hasContract) {
    return [];
  }

  const findings: UnsupportedVariantFinding[] = [];

  for (const attribute of node.attributes) {
    const isJsxAttribute = attribute.type === AST_NODE_TYPES.JSXAttribute;

    if (!isJsxAttribute) {
      continue;
    }

    const finding = getAttributeFinding(attribute, contract);
    const hasFinding = finding !== null;

    if (hasFinding) {
      findings.push(finding);
    }
  }

  return findings;
}

/**
 * Rejects static variant-like values outside public Nex UI component contracts.
 *
 * @remarks
 * TypeScript union props remain the component contract; this rule turns invalid
 * literal values into design-system diagnostics across aliased and namespace
 * imports as well.
 *
 */
export const noUnsupportedComponentVariantsRule = createRule({
  name: "no-unsupported-component-variants",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject static variant, size, and status values unsupported by the public Nex UI component contract.",
    },
    messages: {
      unsupported:
        '{{component}} does not support {{attributeName}} "{{value}}". Use one of: {{allowedValues}}.',
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    const state: ComponentImportState = {
      componentAliases: new Map<string, string>(),
      namespaceAliases: new Set<string>(),
    };

    return {
      ["ImportDeclaration"](node) {
        collectComponentImports(node, state);
      },
      ["JSXOpeningElement"](node) {
        const componentName = getCanonicalComponentName(node.name, state);

        if (componentName === null) {
          return;
        }

        const findings = getUnsupportedVariantFindings(node, componentName);

        for (const finding of findings) {
          context.report({
            node,
            messageId: "unsupported",
            data: {
              allowedValues: finding.allowedValues.join(", "),
              attributeName: finding.attributeName,
              component: componentName,
              value: finding.value,
            },
          });
        }
      },
    };
  },
});
