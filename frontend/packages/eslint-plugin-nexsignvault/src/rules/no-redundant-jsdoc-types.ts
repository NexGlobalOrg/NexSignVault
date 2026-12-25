import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import { hasVoidReturnBehavior } from "@/rules/jsdoc-return-analysis.js";
import {
  getDeclarationDocumentation,
  parseJSDocTags,
} from "@/rules/jsdoc-type-utils.js";

import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

/**
 * Creates rules with stable links to NexSignVault's custom-rule documentation.
 *
 * @remarks
 * Custom rule docs use the same path convention throughout the plugin.
 *
 */
const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://nexsignvault.dev/docs/engineering/custom-eslint-rules#${name}`,
);
/**
 * Message identifiers emitted by this rule.
 *
 * @remarks
 * The identifiers distinguish forbidden parameter/value types from an
 * inaccurate void-return annotation.
 *
 */
type MessageId = "parameterType" | "returnType" | "invalidVoidReturnType";
/**
 * ESLint context specialized to this rule's message identifiers.
 *
 * @remarks
 * No rule options are currently supported.
 *
 */
type RuleContext = TSESLint.RuleContext<MessageId, never[]>;
/**
 * Inputs needed to validate one parsed JSDoc tag.
 *
 * @remarks
 * The object keeps the tag-validation helper within the repository's
 * parameter-count limit.
 *
 */
interface TagInspection {
  /**
   * ESLint context used to report the tag-specific finding.
   *
   * @remarks
   *
   * It shares the active source file and rule metadata.
   *
   */
  context: RuleContext;
  /**
   * Function-like declaration owning the JSDoc block.
   *
   * @remarks
   *
   * The declaration supports accurate return behavior analysis.
   *
   */
  node: TSESTree.Node;
  /**
   * Eligibility for the one permitted JSDoc return type.
   *
   * @remarks
   *
   * It is computed from an explicit return annotation or the function body.
   *
   */
  allowsVoidReturnType: boolean;
  /**
   * Parsed block tag and optional leading type expression.
   *
   * @remarks
   *
   * The tag identifies whether its annotation describes a parameter or result.
   *
   */
  tag: ReturnType<typeof parseJSDocTags>[number];
}
/**
 * JSDoc tags that describe function parameters.
 *
 * @remarks
 * JSDoc aliases are treated consistently with the upstream no-types rule.
 *
 */
const parameterTagNames = new Set(["arg", "argument", "param"]);
/**
 * JSDoc tags that describe a function return value.
 *
 * @remarks
 * Both common spellings are recognized.
 *
 */
const returnTagNames = new Set(["return", "returns"]);

/**
 * Reports any disallowed JSDoc type on a parsed tag.
 *
 * @remarks
 * Only `{void}` on a function with void behavior is permitted.
 *
 * @param inspection - Context, declaration, parsed tag, and void-return
 * eligibility used to validate the annotation.
 *
 * @returns Nothing; violations are reported to ESLint.
 *
 */
function inspectJSDocTag(inspection: TagInspection): void {
  const { context, node, allowsVoidReturnType, tag } = inspection;
  const hasTypeExpression = tag.typeExpression !== undefined;

  if (!hasTypeExpression) {
    return;
  }

  const isParameterTag = parameterTagNames.has(tag.tagName);

  if (isParameterTag) {
    context.report({ node, messageId: "parameterType" });
    return;
  }

  const isReturnTag = returnTagNames.has(tag.tagName);

  if (!isReturnTag) {
    return;
  }

  const isVoidType = tag.typeExpression === "void";

  if (!isVoidType) {
    context.report({ node, messageId: "returnType" });
    return;
  }

  if (!allowsVoidReturnType) {
    context.report({ node, messageId: "invalidVoidReturnType" });
  }
}

/**
 * Validates parameter and return types in one attached JSDoc comment.
 *
 * @remarks
 * Redundant types remain prohibited except for `{void}` on a function whose
 * declared or inferred behavior has no value return.
 *
 * @param context - ESLint context used to inspect comments and report errors.
 *
 * @param node - Function-like declaration currently being visited.
 *
 * @returns Nothing; violations are reported to ESLint.
 *
 */
function inspectJSDocTypes(context: RuleContext, node: TSESTree.Node): void {
  const documentation = getDeclarationDocumentation(context.sourceCode, node);
  const hasDocumentation = documentation !== undefined;

  if (!hasDocumentation) {
    return;
  }

  const tags = parseJSDocTags(documentation);
  const allowsVoidReturnType = hasVoidReturnBehavior(node);

  for (const tag of tags) {
    inspectJSDocTag({ context, node, tag, allowsVoidReturnType });
  }
}

/**
 * Rejects redundant JSDoc types while permitting truthful void-return tags.
 *
 * @remarks
 * This preserves `jsdoc/no-types` coverage for parameters and value returns,
 * while allowing `{void}` only when the function does not return a value.
 *
 */
export const noRedundantJSDocTypesRule = createRule({
  name: "no-redundant-jsdoc-types",
  meta: {
    type: "problem",
    defaultOptions: [],
    docs: {
      description:
        "Disallow redundant JSDoc parameter and return types except for truthful void returns.",
    },
    schema: [],
    messages: {
      parameterType: "Types are not permitted on @param.",
      returnType: "Types are not permitted on @returns.",
      invalidVoidReturnType:
        "The @returns {void} type is permitted only when the function returns no value.",
    },
  },
  /**
   * Registers visitors for function-like declarations with JSDoc comments.
   *
   * @remarks
   * Each visitor delegates to the same tag validator.
   *
   * @param context - ESLint context used for source inspection and reporting.
   *
   * @returns Visitors for supported function and method AST nodes.
   *
   */
  create(context) {
    /**
     * Validates one visited function-like declaration.
     *
     * @remarks
     * The shared validator checks only an attached JSDoc block.
     *
     * @param node - Function-like declaration visited by ESLint.
     *
     * @returns Nothing; violations are reported by the shared rule
     * implementation.
     *
     */
    function inspect(node: TSESTree.Node): void {
      inspectJSDocTypes(context, node);
    }

    return {
      [AST_NODE_TYPES.ArrowFunctionExpression]: inspect,
      [AST_NODE_TYPES.FunctionDeclaration]: inspect,
      [AST_NODE_TYPES.FunctionExpression]: inspect,
      [AST_NODE_TYPES.MethodDefinition]: inspect,
      [AST_NODE_TYPES.TSDeclareFunction]: inspect,
      [AST_NODE_TYPES.TSMethodSignature]: inspect,
    };
  },
});
