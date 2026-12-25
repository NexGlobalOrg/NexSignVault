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
 * UI component packages that would create a second generic component layer.
 *
 * @remarks
 * Low-level positioning and icon packages remain allowed; this list targets
 * libraries that ship reusable interface components owned by Nex UI.
 *
 */
const externalUiPackages = [
  "@ant-design",
  "@blueprintjs",
  "@chakra-ui",
  "@carbon",
  "@elastic/eui",
  "@fluentui",
  "@headlessui/react",
  "@ionic/react",
  "@mantine",
  "@mui",
  "@nextui-org",
  "@primereact",
  "@radix-ui",
  "@react-aria",
  "@shopify/polaris",
  "@syncfusion",
  "antd",
  "ariakit",
  "react-bootstrap",
  "react-aria",
  "react-aria-components",
  "semantic-ui-react",
];

/**
 * Determines whether an import resolves to a prohibited UI package family.
 *
 * @remarks
 * Matching package boundaries avoids rejecting similarly prefixed packages.
 *
 * @param moduleName - Module specifier written in the source file.
 *
 * @returns Whether the specifier names a prohibited package or subpath.
 *
 */
function isExternalUiPackage(moduleName: string): boolean {
  return externalUiPackages.some((packageName) => {
    const isExactPackageMatch = moduleName === packageName;

    if (isExactPackageMatch) {
      return true;
    }

    return moduleName.startsWith(`${packageName}/`);
  });
}

/**
 * Prevents application code from creating a parallel generic UI dependency.
 *
 * @remarks
 * NexSignVault must consume reusable controls from Nex UI; icon, positioning,
 * data, and domain-specific packages are outside this rule's ownership scope.
 *
 */
export const noDirectExternalUiImportsRule = createRule({
  name: "no-direct-external-ui-imports",
  meta: {
    type: "problem",
    docs: {
      description:
        "Keep reusable interface controls in Nex UI instead of importing another component library.",
    },
    messages: {
      forbidden:
        "Import reusable interface controls from @nex-ui/react instead of '{{moduleName}}'.",
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    /**
     * Reports statically named modules that resolve to generic UI packages.
     *
     * @remarks
     * Computed or unknown module names are not evaluated by this rule.
     *
     * @param node - AST node carrying the module specifier.
     *
     * @param moduleName - Literal module name, when statically available.
     *
     * @returns No value; reports statically identifiable UI dependencies.
     *
     */
    function reportModule(
      node: TSESTree.Node,
      moduleName: string | null,
    ): void {
      const isProhibitedModule =
        moduleName !== null && isExternalUiPackage(moduleName);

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
