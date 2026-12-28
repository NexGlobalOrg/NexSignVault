import jsxA11y from "eslint-plugin-jsx-a11y";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

import { webSourceFiles } from "#configuration-scope";

/**
 * React and accessibility rules scoped to the web application source.
 *
 * @remarks
 * React-specific semantics do not leak into non-UI workspace packages.
 *
 */
const reactRecommendedRules = Object.fromEntries(
  Object.entries(react.configs.recommended.rules).filter(
    ([ruleName]) => ruleName !== "react/react-in-jsx-scope",
  ),
);

/**
 * Web application lint rules for React and accessible markup.
 *
 * @remarks
 * Both framework recommendations and the project-specific strict rules remain
 * active for all maintained React source.
 *
 */
const reactConfiguration = [
  {
    files: [webSourceFiles],
    plugins: {
      react,
      "react-hooks": reactHooks,
      "jsx-a11y": jsxA11y,
    },
    settings: {
      react: {
        version: "detect",
      },
    },
    rules: {
      ...reactRecommendedRules,
      ...jsxA11y.configs.recommended.rules,
      "react/jsx-key": "error",
      "react/no-array-index-key": "error",
      "react/no-danger": "error",
      "react/no-unknown-property": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/anchor-has-content": "error",
      "jsx-a11y/aria-props": "error",
      "jsx-a11y/click-events-have-key-events": "error",
      "jsx-a11y/no-static-element-interactions": "error",
    },
  },
];

export default reactConfiguration;
