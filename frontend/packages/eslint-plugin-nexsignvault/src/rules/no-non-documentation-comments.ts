import {
  AST_NODE_TYPES,
  AST_TOKEN_TYPES,
  ESLintUtils,
} from "@typescript-eslint/utils";

/**
 * Creates a rule with the canonical NexSignVault custom-rule documentation URL.
 *
 * @remarks
 * The rule name resolves to its engineering-policy documentation.
 *
 */
const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://nexsignvault.dev/docs/engineering/custom-eslint-rules#${name}`,
);

/**
 * Requires source comments to use documentation-comment syntax.
 *
 * @remarks
 * JSDoc/TSDoc block comments are allowed; all other source comments are
 * reported without an automatic fix so authors can preserve intended meaning.
 *
 */
export const noNonDocumentationCommentsRule = createRule({
  name: "no-non-documentation-comments",
  meta: {
    type: "problem",
    docs: {
      description: "Require JSDoc/TSDoc syntax for source comments.",
    },
    defaultOptions: [],
    messages: {
      documentationOnly:
        "Use an attached JSDoc/TSDoc documentation comment or remove this comment.",
    },
    schema: [],
  },
  create(context) {
    /**
     * Reports source comments that are not JSDoc/TSDoc documentation.
     *
     * @remarks
     * ESLint exposes actual comment tokens, excluding strings and templates.
     *
     * @returns Each non-documentation comment receives a lint diagnostic.
     *
     * @sideEffects Reports lint diagnostics through the rule context.
     *
     */
    function reportNonDocumentationComments(): void {
      const comments = context.sourceCode.getAllComments();

      for (const comment of comments) {
        const isDocumentationComment =
          comment.type === AST_TOKEN_TYPES.Block &&
          comment.value.startsWith("*");

        if (!isDocumentationComment) {
          context.report({
            loc: comment.loc,
            messageId: "documentationOnly",
          });
        }
      }
    }

    return {
      [AST_NODE_TYPES.Program]: reportNonDocumentationComments,
    };
  },
});
