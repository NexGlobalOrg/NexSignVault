import { themeColorTokens } from "@nex-ui/react/theme-tokens";
import stylelint from "stylelint";

import {
  findHardcodedCssColors,
  findUndefinedNexColorTokens,
} from "#scripts/design/validate-css-semantic-colors.mjs";

/**
 * Stylelint rule name used by the semantic color-token check.
 *
 * @remarks
 * The same identifier is configured in the repository Stylelint settings.
 *
 */
const ruleName = "nexsignvault/semantic-color-contract";

/**
 * Public CSS variable names derived from the package's canonical token list.
 *
 * @remarks
 * The scanner compares application references against these names.
 *
 */
const nexUiColorTokens = new Set(
  themeColorTokens.map((token) => `--nex-color-${token}`),
);

/**
 * Selectors that duplicate Nex UI's theme-mode handling.
 *
 * @remarks
 * Application theme changes must be expressed through semantic tokens.
 *
 */
const themeSpecificSelectorPattern =
  /\[data-[\w-]*theme(?:\s*(?:=|\]))|\.theme-(?:light|dark)\b/i;

/**
 * Finds component rules that duplicate Nex UI's theme-mode handling.
 *
 * @remarks
 * Application styles use semantic tokens rather than theme selectors or
 * `prefers-color-scheme` media queries.
 *
 * @param root - Parsed stylesheet owned by Stylelint.
 *
 * @returns Theme-specific rules and media queries with source locations.
 *
 */
export function findThemeSpecificStyles(root) {
  const findings = [];

  root.walkRules((rule) => {
    if (themeSpecificSelectorPattern.test(rule.selector)) {
      findings.push(rule);
    }
  });

  root.walkAtRules((atRule) => {
    if (atRule.params.includes("prefers-color-scheme")) {
      findings.push(atRule);
    }
  });

  return findings.sort(
    (first, second) =>
      (first.source?.start?.line ?? 0) - (second.source?.start?.line ?? 0),
  );
}

/**
 * Reports invalid color usage in parsed application stylesheets.
 *
 * @remarks
 * Stylelint owns stylesheet discovery and parsing; the scanner masks comments
 * and quoted strings before checking literals and semantic color references.
 *
 */
const semanticColorRule = stylelint.createPlugin(
  ruleName,
  (enabled) => (root, result) => {
    if (!enabled) {
      return;
    }

    root.walkDecls((declaration) => {
      const source = `${declaration.prop}: ${declaration.value};`;

      for (const finding of findHardcodedCssColors(source)) {
        stylelint.utils.report({
          message: `${finding.propertyName} uses ${finding.color}; use a Nex UI semantic token.`,
          node: declaration,
          result,
          ruleName,
        });
      }

      for (const token of findUndefinedNexColorTokens(
        declaration.value,
        nexUiColorTokens,
      )) {
        stylelint.utils.report({
          message: `${token} is not defined by the public Nex UI stylesheet.`,
          node: declaration,
          result,
          ruleName,
        });
      }
    });

    for (const node of findThemeSpecificStyles(root)) {
      stylelint.utils.report({
        message: "Theme-specific application styling must use semantic tokens.",
        node,
        result,
        ruleName,
      });
    }
  },
);

export default semanticColorRule;
