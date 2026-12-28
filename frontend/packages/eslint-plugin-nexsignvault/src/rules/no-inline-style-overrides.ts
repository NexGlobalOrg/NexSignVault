import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";

import {
  getSimpleAttributeName,
  getStaticStringValue,
} from "@/utils/jsx-attributes.js";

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
 * Matches direct CSS color literals in JSX styling attributes.
 *
 * @remarks
 * Hexadecimal, functional, and named CSS color syntaxes are rejected so colors
 * stay in semantic tokens or Nex UI component APIs.
 *
 */
const hardcodedColorPattern =
  /#[\da-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\s*\([^)]*\)|\b(?:aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen)\b/i;

/**
 * JSX attribute names whose literal values set a color directly.
 *
 * @remarks
 * These cover HTML presentation attributes and SVG color attributes used by
 * icon or vector markup.
 *
 */
const colorAttributeNames = new Set([
  "backgroundColor",
  "borderColor",
  "color",
  "fill",
  "stroke",
]);

/**
 * Hardcoded color literal found on a JSX styling attribute.
 *
 * @remarks
 * Carries the attribute name and the matched literal so the rule can report
 * both in a single diagnostic payload.
 *
 */
interface HardcodedColorFinding {
  /**
   * JSX attribute name whose value contains the color.
   *
   * @remarks
   * Always one of the known color attribute names.
   *
   */
  readonly attributeName: string;
  /**
   * Color literal matched in the attribute value.
   *
   * @remarks
   * Preserves the original static attribute text instead of a normalized color.
   *
   */
  readonly color: string;
}

/**
 * Checks whether a styling attribute contains a hardcoded color literal.
 *
 * @remarks
 * The attribute name must be a known color attribute and its static value must
 * contain a color literal; dynamic expressions are not evaluated.
 *
 * @param node - JSX attribute to inspect.
 *
 * @returns The color literal when one is present, otherwise null.
 *
 */
function getHardcodedColorAttribute(
  node: TSESTree.JSXAttribute,
): HardcodedColorFinding | null {
  const attributeName = getSimpleAttributeName(node);
  const isColorAttribute =
    attributeName !== null && colorAttributeNames.has(attributeName);

  if (!isColorAttribute) {
    return null;
  }

  const staticValue = getStaticStringValue(node.value);
  const hasColorLiteral =
    staticValue !== null && hardcodedColorPattern.test(staticValue);

  if (!hasColorLiteral) {
    return null;
  }

  return { attributeName, color: staticValue };
}

/**
 * Rejects inline styles and hardcoded color literals in application JSX.
 *
 * @remarks
 * Inline styles bypass semantic CSS tokens and shared component geometry, and
 * literal colors break theme parity. Use Nex UI component APIs, className
 * composition, or semantic token declarations in stylesheets instead.
 *
 */
export const noInlineStyleOverridesRule = createRule({
  name: "no-inline-style-overrides",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject inline style overrides and hardcoded color literals in application JSX.",
    },
    messages: {
      hardcodedColor:
        "Do not hardcode color '{{color}}' in the {{attributeName}} attribute; use a Nex UI semantic token or component API.",
      inlineStyle:
        "Do not use inline style overrides in application JSX; use shared Nex UI components or semantic tokens in CSS.",
    },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    return {
      ["JSXOpeningElement"](node) {
        for (const attribute of node.attributes) {
          const isJsxAttribute = attribute.type === AST_NODE_TYPES.JSXAttribute;

          if (!isJsxAttribute) {
            continue;
          }

          const attributeName = getSimpleAttributeName(attribute);
          const isStyleAttribute = attributeName === "style";

          if (isStyleAttribute) {
            context.report({
              node: attribute,
              messageId: "inlineStyle",
            });
            continue;
          }

          const colorFinding = getHardcodedColorAttribute(attribute);

          if (colorFinding !== null) {
            context.report({
              node: attribute,
              messageId: "hardcodedColor",
              data: {
                attributeName: colorFinding.attributeName,
                color: colorFinding.color,
              },
            });
          }
        }
      },
    };
  },
});
