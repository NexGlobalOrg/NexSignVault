import { ESLintUtils } from "@typescript-eslint/utils";

import { createModuleImportVisitors } from "@/rules/module-import-visitors.js";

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
 * Browser automation packages that must not be imported by source files.
 *
 * @remarks
 * Unit-test libraries such as Vitest and Testing Library remain allowed.
 *
 */
const unauthorizedFrameworkPackages = [
  "@playwright/test",
  "playwright",
  "playwright-core",
  "cypress",
  "puppeteer",
  "puppeteer-core",
  "selenium-webdriver",
];
/**
 * Number of leading path segments in a scoped npm package name.
 *
 * @remarks
 * Scoped package matching includes both the organization and package name.
 *
 */
const scopedPackageSegmentCount = 2;

/**
 * Determines whether an import resolves to a browser automation test package.
 *
 * @remarks
 * Matching package boundaries avoids rejecting similarly prefixed modules.
 *
 * @param moduleName - Module specifier written in the source file.
 *
 * @returns Whether the specifier names an unauthorized package or subpath.
 *
 */
function isUnauthorizedFramework(moduleName: string): boolean {
  const packageSegments = moduleName.split("/");
  const isScopedPackageName = moduleName.startsWith("@");
  const packageName = isScopedPackageName
    ? packageSegments.slice(0, scopedPackageSegmentCount).join("/")
    : packageSegments[0];

  return (
    packageName !== undefined &&
    (unauthorizedFrameworkPackages.includes(packageName) ||
      packageName.startsWith("@cypress/"))
  );
}

/**
 * Keeps all executable source and test files within the unit-test-only policy.
 *
 * @remarks
 * The rule rejects static imports of browser automation frameworks while
 * allowing isolated runners and component-testing utilities.
 *
 */
export const noUnauthorizedTestFrameworksRule = createRule({
  name: "no-unauthorized-test-frameworks",
  meta: {
    type: "problem",
    docs: {
      description:
        "Keep automated testing within isolated unit-test tools instead of browser automation frameworks.",
    },
    messages: {
      forbidden:
        "Use isolated unit-testing tools; '{{moduleName}}' is an unauthorized browser automation testing framework.",
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    /**
     * Reports statically named imports of unauthorized test frameworks.
     *
     * @remarks
     * Computed or unknown module names are not evaluated by this rule.
     *
     * @param node - AST node carrying the module specifier.
     *
     * @param moduleName - Literal module name, when statically available.
     *
     * @returns No value; reports statically identifiable frameworks.
     *
     */
    function reportModule(
      node: TSESTree.Node,
      moduleName: string | null,
    ): void {
      const isProhibitedModule =
        moduleName !== null && isUnauthorizedFramework(moduleName);

      if (isProhibitedModule) {
        context.report({
          node,
          messageId: "forbidden",
          data: { moduleName },
        });
      }
    }

    return createModuleImportVisitors(reportModule);
  },
});
