import { fileURLToPath } from "node:url";

/**
 * Absolute workspace location used by TypeScript-aware lint resolvers.
 *
 * @remarks
 * Resolving from the shared config keeps package-local imports consistent.
 *
 */
export const workspaceRoot = fileURLToPath(
  new URL("../../../", import.meta.url),
);

/**
 * Source glob for TypeScript files in the web application.
 *
 * @remarks
 * The pattern scopes type-aware application rules to maintained source code.
 *
 */
export const webSourceFiles = "src/**/*.{ts,tsx}";

/**
 * Source glob for TypeScript files in workspace packages, including contracts.
 *
 * @remarks
 * Both TypeScript and TSX package source receive project-aware checks.
 *
 */
const packageSourceFiles = "packages/*/src/**/*.{ts,tsx}";

/**
 * Source groups that use project-aware TypeScript lint rules.
 *
 * @remarks
 * These patterns track the web application and all workspace packages.
 *
 */
export const sourceFiles = [webSourceFiles, packageSourceFiles];

/**
 * TypeScript extensions parsed using the strict TypeScript configurations.
 *
 * @remarks
 * Includes application code, package code, scripts, and tooling files.
 *
 */
export const typeScriptFiles = ["**/*.{ts,tsx,mts,cts}"];

/**
 * JavaScript and TypeScript extensions maintained by the frontend workspace.
 *
 * @remarks
 * Reusing this brace group keeps lint scopes aligned without duplicating
 * extension lists.
 *
 */
const sourceFileExtensions = "{js,jsx,ts,tsx,mjs,cjs,mts,cts}";

/**
 * Application, package, and script files receiving shared code-quality rules.
 *
 * @remarks
 * The scope matches maintained application, workspace package, and script code.
 *
 */
export const handwrittenFiles = [
  `src/**/*${sourceFileExtensions}`,
  `packages/**/*${sourceFileExtensions}`,
  `scripts/**/*${sourceFileExtensions}`,
];

/**
 * All maintained JavaScript and TypeScript files subject to documentation rules.
 *
 * @remarks
 * Root tooling, test utilities, and application code share the same source
 * documentation standard; generated assets are excluded by the leading config.
 *
 */
export const documentationFiles = [
  `src/**/*${sourceFileExtensions}`,
  `packages/**/*${sourceFileExtensions}`,
  `scripts/**/*${sourceFileExtensions}`,
  `e2e/**/*${sourceFileExtensions}`,
  `tests/**/*${sourceFileExtensions}`,
  `*${sourceFileExtensions}`,
  `.*${sourceFileExtensions}`,
];
