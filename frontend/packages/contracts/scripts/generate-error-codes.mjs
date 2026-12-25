import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
/**
 * Parsed definitions used to construct the generated error-code module.
 *
 * @remarks
 *
 * The catalog is read from the canonical repository-root contracts directory
 * after changing to this generated TypeScript package.
 *
 */
const catalog = JSON.parse(
  await readFile("../../../contracts/errors/error-codes.json", "utf8"),
);
/**
 * Catalog entries retained in their source order for deterministic output.
 *
 * @remarks
 *
 * Each entry pairs an error-code key with its HTTP status, message, and
 * parameter metadata.
 *
 */
const entries = Object.entries(catalog);

/**
 * Converts an underscore-separated error code to its exported identifier.
 *
 * @remarks
 *
 * Each component is lowercased and capitalized before components are joined.
 *
 * @param errorCode - Catalog code to convert.
 *
 * @returns The PascalCase identifier used in the generated object.
 *
 */
function toIdentifier(errorCode) {
  return errorCode
    .toLowerCase()
    .split("_")
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("");
}

/**
 * Renders the catalog as TypeScript declarations and definitions.
 *
 * @remarks
 *
 * The output includes literal error-code values, definitions, and the
 * code-specific parameter type; catalog order is preserved.
 *
 * @returns The complete generated TypeScript source.
 *
 */
function renderCatalog() {
  const errorCodeEntries = entries
    .map(([errorCode]) => `  ${toIdentifier(errorCode)}: "${errorCode}",`)
    .join("\n");
  const definitions = entries
    .map(([errorCode, definition]) => {
      const parameterEntries = Object.entries(definition.params)
        .map(([name, type]) => `      ${name}: "${type}",`)
        .join("\n");
      const params = parameterEntries ? `{\n${parameterEntries}\n    }` : "{}";

      return [
        `  [ErrorCodes.${toIdentifier(errorCode)}]: {`,
        `    httpStatus: ${definition.httpStatus},`,
        `    title: ${JSON.stringify(definition.title)},`,
        `    description: ${JSON.stringify(definition.description)},`,
        `    params: ${params},`,
        "  },",
      ].join("\n");
    })
    .join("\n");
  const header = [
    "export const ErrorCodes = {",
    errorCodeEntries,
    "} as const;",
    "",
    "export type ErrorCode =",
    "  (typeof ErrorCodes)[keyof typeof ErrorCodes];",
    "",
    "export interface ErrorCodeDefinition {",
    "  readonly httpStatus: number;",
    "  readonly title: string;",
    "  readonly description: string;",
    '  readonly params: Readonly<Record<string, "number" | "string">>;',
    "}",
    "",
    "export const errorCodeCatalog = {",
    definitions,
    "} as const satisfies Record<ErrorCode, ErrorCodeDefinition>;",
    "",
    "export type ErrorCodeParameters<Code extends ErrorCode> = {",
    '  readonly [Parameter in keyof (typeof errorCodeCatalog)[Code]["params"]]:',
    '    (typeof errorCodeCatalog)[Code]["params"][Parameter] extends "number"',
    "      ? number",
    "      : string;",
    "};",
    "",
  ];

  return header.join("\n");
}

/**
 * Source text generated from the current catalog.
 *
 * @remarks
 *
 * This value is compared with the checked-in output in check mode and written
 * in generation mode.
 *
 */
const generatedContent = renderCatalog();
/**
 * Existing generated source, or `null` when the output file is absent.
 *
 * @remarks
 *
 * Other file-read errors are rethrown rather than treated as a missing file.
 *
 */
let currentContent = null;
try {
  currentContent = await readFile(
    "./src/generated/error-codes.generated.ts",
    "utf8",
  );
} catch (error) {
  const isMissingGeneratedFile =
    error instanceof Error && "code" in error && error.code === "ENOENT";

  if (!isMissingGeneratedFile) {
    throw error;
  }
}
/**
 * Whether the script was invoked in non-writing verification mode.
 *
 * @remarks
 *
 * The `--check` option reports stale generated output without rewriting it.
 *
 */
const shouldCheck = process.argv.includes("--check");
/**
 * Whether the existing output exactly matches the generated source.
 *
 * @remarks
 *
 * A missing output file is represented by `null` and therefore is stale.
 *
 */
const isGeneratedContentCurrent = currentContent === generatedContent;

if (shouldCheck && !isGeneratedContentCurrent) {
  console.error("Generated error-code types are stale. Run pnpm generate.");
  process.exitCode = 1;
} else if (!shouldCheck) {
  await writeFile("src/generated/error-codes.generated.ts", generatedContent);
}
