import parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { afterAll, describe, it } from "vitest";

import { noUnsupportedComponentVariantsRule } from "@/rules/no-unsupported-component-variants.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

/**
 * Rendered allowed size values for Button and IconButton diagnostics.
 *
 * @remarks
 * Shared by the aliased Button and IconButton invalid cases so the expected
 * diagnostic text stays aligned with the component contracts.
 *
 */
const sizeAllowedValues = "sm, md, lg, icon";

/**
 * Rendered allowed variant values for Badge and Toast diagnostics.
 *
 * @remarks
 * Shared by the namespace Badge and named Toast invalid cases so the expected
 * diagnostic text stays aligned with the component contracts.
 *
 */
const variantAllowedValues = "neutral, success, warning, danger, info";

/**
 * Parser-backed tests for static Nex UI component variant validation.
 *
 * @remarks
 * Examples cover supported literal values, aliased and namespace imports,
 * dynamic expressions, and non-Nex UI components.
 *
 */
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      sourceType: "module",
      ecmaVersion: "latest",
      ecmaFeatures: { jsx: true },
    },
  },
});

ruleTester.run(
  "no-unsupported-component-variants",
  noUnsupportedComponentVariantsRule,
  {
    valid: [
      'import { Button } from "@nex-ui/react"; <Button variant="ghost" size="sm" />;',
      'import { Button as PrimaryAction } from "@nex-ui/react"; <PrimaryAction variant="primary" />;',
      'import * as Nexus from "@nex-ui/react"; <Nexus.Badge variant="success" />;',
      'import { Button } from "@nex-ui/react"; <Button variant={variant} />;',
      'import { Button } from "@/shared/Button.js"; <Button variant="filled" />;',
      'import { Icon } from "@nex-ui/react"; <Icon name="file-text" size={18} />;',
      'import { FileUpload } from "@nex-ui/react"; <FileUpload status="uploading" />;',
      '<Button variant="filled" />;',
    ],
    invalid: [
      {
        code: 'import { Button } from "@nex-ui/react"; <Button variant="filled" />;',
        errors: [
          {
            messageId: "unsupported",
            data: {
              allowedValues: "primary, secondary, outline, ghost, destructive",
              attributeName: "variant",
              component: "Button",
              value: "filled",
            },
          },
        ],
      },
      {
        code: 'import { Button as PrimaryAction } from "@nex-ui/react"; <PrimaryAction size="xl" />;',
        errors: [
          {
            messageId: "unsupported",
            data: {
              allowedValues: sizeAllowedValues,
              attributeName: "size",
              component: "Button",
              value: "xl",
            },
          },
        ],
      },
      {
        code: 'import * as Nexus from "@nex-ui/react"; <Nexus.Badge variant="error" />;',
        errors: [
          {
            messageId: "unsupported",
            data: {
              allowedValues: variantAllowedValues,
              attributeName: "variant",
              component: "Badge",
              value: "error",
            },
          },
        ],
      },
      {
        code: 'import { Toast } from "@nex-ui/react"; <Toast variant="error" />;',
        errors: [
          {
            messageId: "unsupported",
            data: {
              allowedValues: variantAllowedValues,
              attributeName: "variant",
              component: "Toast",
              value: "error",
            },
          },
        ],
      },
      {
        code: 'import { FileUpload } from "@nex-ui/react"; <FileUpload status="failed" />;',
        errors: [
          {
            messageId: "unsupported",
            data: {
              allowedValues: "idle, uploading, success, error",
              attributeName: "status",
              component: "FileUpload",
              value: "failed",
            },
          },
        ],
      },
      {
        code: 'import { IconButton } from "@nex-ui/react"; <IconButton size="huge" />;',
        errors: [
          {
            messageId: "unsupported",
            data: {
              allowedValues: sizeAllowedValues,
              attributeName: "size",
              component: "IconButton",
              value: "huge",
            },
          },
        ],
      },
    ],
  },
);
