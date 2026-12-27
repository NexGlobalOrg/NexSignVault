/**
 * Matches direct CSS color literals across supported color syntaxes.
 *
 * @remarks
 * The rule covers hexadecimal, functional, and named CSS colors.
 *
 */
const hardcodedColorPattern =
  /#[\da-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\s*\([^)]*\)|\b(?:aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen)\b/gi;

/**
 * Matches declaration names and values while excluding block delimiters.
 *
 * @remarks
 * Quoted strings and comments are masked before declarations are extracted.
 *
 */
const declarationPattern = /(?:^|[;{}])\s*([-\w]+)\s*:\s*([^;{}]*)/gm;

/**
 * Matches CSS comments and quoted strings, including escaped quotes.
 *
 * @remarks
 * Replacing these matches with whitespace preserves source line positions.
 *
 */
const commentOrStringPattern =
  /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g;

/**
 * Matches public Nex UI color custom-property references.
 *
 * @remarks
 * The scanner applies this pattern after masking comments and strings.
 *
 */
const nexColorTokenReferencePattern = /var\(\s*(--nex-color-[\w-]+)/g;

/**
 * Masks CSS comments and quoted strings without changing source locations.
 *
 * @remarks
 * Masking keeps color-like documentation and content strings out of lint results.
 *
 * @param source - Complete stylesheet or declaration text.
 *
 * @returns Text with comment and string contents replaced by spaces.
 *
 */
function maskCommentsAndStrings(source) {
  return source.replaceAll(commentOrStringPattern, (match) =>
    match.replaceAll(/[^\r\n]/g, " "),
  );
}

/**
 * Finds non-semantic color literals inside CSS declaration values.
 *
 * @remarks
 * Comments, selectors, and quoted content are excluded from findings.
 *
 * @param source - Complete stylesheet or declaration text.
 *
 * @returns Property, literal, and source line for each direct color.
 *
 */
export function findHardcodedCssColors(source) {
  const maskedSource = maskCommentsAndStrings(source);
  const findings = [];

  for (const match of maskedSource.matchAll(declarationPattern)) {
    const propertyName = match[1];
    const value = match[2];
    const declarationStart =
      (match.index ?? 0) + match[0].indexOf(propertyName);
    const line = source.slice(0, declarationStart).split("\n").length;

    for (const colorMatch of value.matchAll(hardcodedColorPattern)) {
      findings.push({
        color: colorMatch[0],
        line,
        propertyName,
      });
    }
  }

  return findings;
}

/**
 * Finds references to Nex UI color tokens absent from the public stylesheet.
 *
 * @remarks
 * Comments and quoted strings do not contribute token references.
 *
 * @param source - CSS declaration source to inspect.
 *
 * @param availableTokens - Color token names exposed by Nex UI.
 *
 * @returns Referenced Nex UI color tokens not defined by the public package.
 *
 */
export function findUndefinedNexColorTokens(source, availableTokens) {
  const knownTokens = new Set(availableTokens);
  const references = new Set();
  const maskedSource = maskCommentsAndStrings(source);

  for (const match of maskedSource.matchAll(nexColorTokenReferencePattern)) {
    const token = match[1];

    if (token !== undefined && !knownTokens.has(token)) {
      references.add(token);
    }
  }

  return [...references];
}
