import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noCrossFeaturePrivateImportsRule } from "@/rules/no-cross-feature-private-imports.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * RuleTester configured for representative feature-boundary source paths.
 *
 * @remarks
 * Cases cover public imports, private cross-feature imports, and composition
 * root adapter bindings.
 *
 */
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      sourceType: "module",
      ecmaVersion: "latest",
    },
  },
});

/**
 * Workspace path used by app-level feature import fixtures.
 *
 * @remarks
 * Shared use keeps the public and private import cases in the same source
 * location.
 *
 */
const appPageFilename = "/repo/frontend/src/app/components/AppPage.tsx";
/**
 * Workspace path used by same-feature import cases.
 *
 * @remarks
 * The feature's own implementation may use private sibling modules.
 *
 */
const envelopePageFilename =
  "/repo/frontend/src/modules/envelopes/presentation/pages/EnvelopePage.tsx";
/**
 * Private HTTP adapter used to test the composition root exception.
 *
 * @remarks
 * Non-composition UI locations must not import this implementation.
 *
 */
const envelopeHttpAdapterSpecifier =
  "@/modules/envelopes/adapters/http/envelope-api.js";
/**
 * Private presentation import used by invalid cross-feature fixtures.
 *
 * @remarks
 * It must be rejected both from another feature and from app composition.
 *
 */
const privateEnvelopeTableImport =
  'import { EnvelopeTable } from "@/modules/envelopes/presentation/components/EnvelopeTable.js";';
/**
 * Workspace path for application composition fixtures.
 *
 * @remarks
 * The location may bind adapters, but not private presentation modules.
 *
 */
const appCompositionFilename =
  "/repo/frontend/src/app/composition/app-dependencies.ts";
/**
 * Workspace path for application hooks that must not import adapters directly.
 *
 * @remarks
 * Dynamic and CommonJS import cases share this source location.
 *
 */
const useEnvelopeStateFilename =
  "/repo/frontend/src/app/hooks/use-envelope-state.ts";
/**
 * Expected diagnostic shared by prohibited import cases.
 *
 * @remarks
 * All unsupported feature imports report the same rule message identifier.
 *
 */
const privateFeatureImportError = {
  messageId: "privateFeatureImport",
} as const;

ruleTester.run(
  "no-cross-feature-private-imports",
  noCrossFeaturePrivateImportsRule,
  {
    valid: [
      {
        code: 'import { Envelope } from "@/modules/envelopes/presentation/index.js";',
        filename: appPageFilename,
      },
      {
        code: privateEnvelopeTableImport,
        filename: envelopePageFilename,
      },
      {
        code: 'import { mapEnvelopeListItem } from "@/modules/envelopes/presentation/models/envelope.js";',
        filename: envelopePageFilename,
      },
      {
        code: `import { createEnvelope } from "${envelopeHttpAdapterSpecifier}";`,
        filename: appCompositionFilename,
      },
    ],
    invalid: [
      {
        code: privateEnvelopeTableImport,
        filename:
          "/repo/frontend/src/modules/dashboard/presentation/pages/Dashboard.tsx",
        errors: [privateFeatureImportError],
      },
      {
        code: 'export { EnvelopePage } from "@/modules/envelopes/presentation/pages/EnvelopePage.js";',
        filename: appPageFilename,
        errors: [privateFeatureImportError],
      },
      {
        code: `import("${envelopeHttpAdapterSpecifier}");`,
        filename: useEnvelopeStateFilename,
        errors: [privateFeatureImportError],
      },
      {
        code: privateEnvelopeTableImport,
        filename: appCompositionFilename,
        errors: [privateFeatureImportError],
      },
      {
        code: `require("${envelopeHttpAdapterSpecifier}");`,
        filename: useEnvelopeStateFilename,
        errors: [privateFeatureImportError],
      },
    ],
  },
);
