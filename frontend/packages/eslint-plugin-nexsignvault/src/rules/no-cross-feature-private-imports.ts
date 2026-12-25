import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import type { TSESTree } from "@typescript-eslint/utils";

/**
 * Creates rules with canonical NexSignVault documentation URLs.
 *
 * @remarks
 * Rule pages are linked by the supplied rule name.
 *
 */
const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://nexsignvault.dev/docs/engineering/custom-eslint-rules#${name}`,
);

/**
 * Represents feature identity and the path requested within that feature.
 *
 * @remarks
 * Only application-local feature aliases are represented.
 *
 */
interface FeatureImport {
  /**
   * Target feature directory name.
   *
   * @remarks
   * This identifies the owning feature boundary.
   *
   */
  readonly featureName: string;
  /**
   * Path inside the target feature.
   *
   * @remarks
   * Public module indexes are the only allowed cross-feature targets.
   *
   */
  readonly featurePath: string;
}

/**
 * Extracts a feature identity from an application source path.
 *
 * @remarks
 * Paths are normalized to support Windows and POSIX separators.
 *
 * @param filename - Absolute or workspace-relative source file path.
 *
 * @returns The enclosing feature name, or null outside feature directories.
 *
 */
function getSourceFeatureName(filename: string): string | null {
  const normalizedFilename = filename.replaceAll("\\", "/");
  const featurePathMatch = /(?:^|\/)frontend\/src\/modules\/([^/]+)\//.exec(
    normalizedFilename,
  );
  const hasFeaturePath = featurePathMatch !== null;

  if (!hasFeaturePath) {
    return null;
  }

  return featurePathMatch[1] ?? null;
}

/**
 * Extracts a feature target from an application alias.
 *
 * @remarks
 * Other aliases and workspace package specifiers are ignored.
 *
 * @param specifier - Static module specifier to inspect.
 *
 * @returns Feature identity and subpath, or null for non-feature imports.
 *
 */
function getFeatureImport(specifier: string): FeatureImport | null {
  const featureImportMatch = /^@\/modules\/([^/]+)\/(.+)$/.exec(specifier);
  const hasFeatureImport = featureImportMatch !== null;

  if (!hasFeatureImport) {
    return null;
  }

  const featureName = featureImportMatch[1];
  const featurePath = featureImportMatch[2];
  const hasFeatureDetails =
    featureName !== undefined && featurePath !== undefined;

  if (!hasFeatureDetails) {
    return null;
  }

  return { featureName, featurePath };
}

/**
 * Narrows an optional syntax node to a string literal module specifier.
 *
 * @remarks
 * Non-literal and non-string expressions are ignored.
 *
 * @param node - Optional syntax node containing a specifier.
 *
 * @returns The string value, or null when the node is not a string literal.
 *
 */
function getStringLiteralSpecifier(
  node: TSESTree.Node | null | undefined,
): string | null {
  const hasNode = node !== null && node !== undefined;
  if (!hasNode) {
    return null;
  }

  const isStringLiteral =
    node.type === AST_NODE_TYPES.Literal && typeof node.value === "string";

  return isStringLiteral ? node.value : null;
}

/**
 * Reads a literal module specifier from supported import syntax.
 *
 * @remarks
 * Static imports and exports, dynamic imports, and TypeScript import types
 * with string literals are analyzed.
 *
 * @param node - Syntax node that may contain a module specifier.
 *
 * @returns The literal module specifier, or null when unavailable.
 *
 */
function getStaticModuleSpecifier(node: TSESTree.Node): string | null {
  const isStaticImportOrExport =
    node.type === AST_NODE_TYPES.ImportDeclaration ||
    node.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    node.type === AST_NODE_TYPES.ExportAllDeclaration;

  return isStaticImportOrExport ? getStringLiteralSpecifier(node.source) : null;
}

/**
 * Reads a literal specifier from a dynamic import expression.
 *
 * @remarks
 * Non-literal import expressions are not statically enforceable.
 *
 * @param node - Syntax node that may be a dynamic import.
 *
 * @returns The import specifier, or null for other expressions.
 *
 */
function getDynamicModuleSpecifier(node: TSESTree.Node): string | null {
  const isDynamicImport = node.type === AST_NODE_TYPES.ImportExpression;

  return isDynamicImport ? getStringLiteralSpecifier(node.source) : null;
}

/**
 * Reads a literal specifier from a TypeScript import type.
 *
 * @remarks
 * TypeScript import types use a string literal source.
 *
 * @param node - Syntax node that may be an import type.
 *
 * @returns The import specifier, or null for other syntax nodes.
 *
 */
function getTypeModuleSpecifier(node: TSESTree.Node): string | null {
  const isTypeImport = node.type === AST_NODE_TYPES.TSImportType;

  return isTypeImport ? node.source.value : null;
}

/**
 * Reads a literal specifier from a single-argument CommonJS require call.
 *
 * @remarks
 * Other calls and dynamic arguments are not statically enforceable.
 *
 * @param node - Syntax node that may be a require call.
 *
 * @returns The required module specifier, or null for other calls.
 *
 */
function getRequiredModuleSpecifier(node: TSESTree.Node): string | null {
  const isCallExpression = node.type === AST_NODE_TYPES.CallExpression;
  const isRequireCall =
    isCallExpression &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === "require" &&
    node.arguments.length === 1;

  return isRequireCall ? getStringLiteralSpecifier(node.arguments[0]) : null;
}

/**
 * Reads a literal module specifier from supported import syntax.
 *
 * @remarks
 * Static imports and exports, dynamic imports, TypeScript import types, and
 * one-argument CommonJS require calls are analyzed.
 *
 * @param node - Syntax node that may contain a module specifier.
 *
 * @returns The literal module specifier, or null when unavailable.
 *
 */
function getModuleSpecifier(node: TSESTree.Node): string | null {
  return (
    getStaticModuleSpecifier(node) ??
    getDynamicModuleSpecifier(node) ??
    getTypeModuleSpecifier(node) ??
    getRequiredModuleSpecifier(node)
  );
}

/**
 * Identifies documented public entry points for a feature module.
 *
 * @remarks
 * Application, domain, and presentation exports are available through index
 * files; implementation files remain private to their owning feature.
 *
 * @param featurePath - Path within the target feature.
 *
 * @returns Whether the path names a public feature index.
 *
 */
function isPublicFeatureEntry(featurePath: string): boolean {
  return /^(?:application|domain|presentation)\/index\.js$/.test(featurePath);
}

/**
 * Checks whether a source file is the application composition root.
 *
 * @remarks
 * This root is the sole app-layer location allowed to bind feature adapters.
 *
 * @param filename - Source file path provided by ESLint.
 *
 * @returns Whether the source file belongs to app composition.
 *
 */
function isCompositionRoot(filename: string): boolean {
  const normalizedFilename = filename.replaceAll("\\", "/");
  return /(?:^|\/)frontend\/src\/app\/composition\//.test(normalizedFilename);
}

/**
 * ESLint rule requiring public feature exports across module boundaries.
 *
 * @remarks
 * Intra-feature implementation imports are allowed; app composition may bind
 * adapters, while all other cross-feature imports must use a public index.
 *
 * @example
 * Configure `"nexsignvault/no-cross-feature-private-imports": "error"` for the web app.
 */
export const noCrossFeaturePrivateImportsRule = createRule({
  name: "no-cross-feature-private-imports",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require public feature indexes for imports crossing feature boundaries.",
    },
    schema: [],
    messages: {
      privateFeatureImport:
        "Cross-feature imports must use the target feature's public application, domain, or presentation index.",
    },
    defaultOptions: [],
  },
  /**
   * Builds visitors that report private cross-feature imports.
   *
   * @remarks
   * Imports within one feature and adapter bindings in app composition are
   * exempt from the public-index requirement.
   *
   * @param context - ESLint context for the current source file.
   *
   * @returns A visitor map for static and dynamic import forms.
   *
   */
  create(context) {
    const sourceFeatureName = getSourceFeatureName(context.filename);
    const isComposition = isCompositionRoot(context.filename);

    /**
     * Reports feature implementation imports that cross a public boundary.
     *
     * @remarks
     * Non-feature aliases and valid public indexes are ignored.
     *
     * @param node - Import-related syntax node to inspect.
     *
     * @returns Nothing; a diagnostic is emitted for a private import.
     *
     * @sideEffects Adds an ESLint diagnostic through the rule context.
     *
     */
    function reportPrivateFeatureImport(node: TSESTree.Node): void {
      const specifier = getModuleSpecifier(node);
      const hasSpecifier = specifier !== null;

      if (!hasSpecifier) {
        return;
      }

      const featureImport = getFeatureImport(specifier);
      const isFeatureImport = featureImport !== null;

      if (!isFeatureImport) {
        return;
      }

      const isSameFeature = sourceFeatureName === featureImport.featureName;
      const isPublicEntry = isPublicFeatureEntry(featureImport.featurePath);
      const isCompositionAdapterImport =
        isComposition && featureImport.featurePath.startsWith("adapters/");
      const hasPublicBoundary =
        isSameFeature || isPublicEntry || isCompositionAdapterImport;

      if (!hasPublicBoundary) {
        context.report({ node, messageId: "privateFeatureImport" });
      }
    }

    return {
      [AST_NODE_TYPES.ImportDeclaration]: reportPrivateFeatureImport,
      [AST_NODE_TYPES.ExportNamedDeclaration]: reportPrivateFeatureImport,
      [AST_NODE_TYPES.ExportAllDeclaration]: reportPrivateFeatureImport,
      [AST_NODE_TYPES.ImportExpression]: reportPrivateFeatureImport,
      [AST_NODE_TYPES.TSImportType]: reportPrivateFeatureImport,
      [AST_NODE_TYPES.CallExpression]: reportPrivateFeatureImport,
    };
  },
});
