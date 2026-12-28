import { documentationRemarksRule } from "@/rules/documentation-remarks.js";
import { noBrowserNativeValidationRule } from "@/rules/no-browser-native-validation.js";
import { noCrossFeaturePrivateImportsRule } from "@/rules/no-cross-feature-private-imports.js";
import { noDirectExternalUiImportsRule } from "@/rules/no-direct-external-ui-imports.js";
import { noInlineStyleOverridesRule } from "@/rules/no-inline-style-overrides.js";
import { noNativeTitleTooltipsRule } from "@/rules/no-native-title-tooltips.js";
import { noNonDocumentationCommentsRule } from "@/rules/no-non-documentation-comments.js";
import { noRedundantJSDocTypesRule } from "@/rules/no-redundant-jsdoc-types.js";
import { noRelativeImportsRule } from "@/rules/no-relative-imports.js";
import { noSimulatedAsyncDelayRule } from "@/rules/no-simulated-async-delay.js";
import { noTimezoneBypassRule } from "@/rules/no-timezone-bypass.js";
import { noTimezoneOffsetIdentifierRule } from "@/rules/no-timezone-offset-identifier.js";
import { noUnauthorizedNativeControlsRule } from "@/rules/no-unauthorized-native-controls.js";
import { noUnauthorizedTestFrameworksRule } from "@/rules/no-unauthorized-test-frameworks.js";
import { noUnsupportedComponentVariantsRule } from "@/rules/no-unsupported-component-variants.js";
import { semanticConditionsRule } from "@/rules/semantic-conditions.js";

/**
 * ESLint plugin metadata and the repository's custom rule implementations.
 *
 * @remarks
 *
 * Rules are keyed by their names without a plugin prefix so consumers can
 * register the plugin as `nexsignvault`.
 *
 */
const plugin = {
  meta: {
    name: "@nexsignvault/eslint-plugin-nexsignvault",
    version: "0.1.0",
  },
  rules: {
    ["no-cross-feature-private-imports"]: noCrossFeaturePrivateImportsRule,
    ["documentation-remarks"]: documentationRemarksRule,
    ["no-browser-native-validation"]: noBrowserNativeValidationRule,
    ["no-direct-external-ui-imports"]: noDirectExternalUiImportsRule,
    ["no-non-documentation-comments"]: noNonDocumentationCommentsRule,
    ["no-native-title-tooltips"]: noNativeTitleTooltipsRule,
    ["no-inline-style-overrides"]: noInlineStyleOverridesRule,
    ["no-simulated-async-delay"]: noSimulatedAsyncDelayRule,
    ["no-unauthorized-native-controls"]: noUnauthorizedNativeControlsRule,
    ["no-relative-imports"]: noRelativeImportsRule,
    ["no-redundant-jsdoc-types"]: noRedundantJSDocTypesRule,
    ["no-unauthorized-test-frameworks"]: noUnauthorizedTestFrameworksRule,
    ["no-unsupported-component-variants"]: noUnsupportedComponentVariantsRule,
    ["no-timezone-bypass"]: noTimezoneBypassRule,
    ["no-timezone-offset-identifier"]: noTimezoneOffsetIdentifierRule,
    ["semantic-conditions"]: semanticConditionsRule,
  },
  configs: {},
  processors: {},
};

export default plugin;
/**
 * Rule collection exposed for consumers that configure individual rules.
 *
 * @remarks
 *
 * The default export remains the complete plugin object, including its
 * metadata and empty config and processor collections.
 *
 */
export const rules = plugin.rules;
