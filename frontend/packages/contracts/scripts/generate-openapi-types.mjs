import { open, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import openapiTS, { astToString } from "openapi-typescript";
import ts from "typescript";
import { parse } from "yaml";

/**
 * Removes generator-only metadata from emitted documentation comments.
 *
 * @remarks
 * OpenAPI remains the source of validation metadata, while generated TypeScript
 * comments retain human-readable descriptions instead of `Format`, `@enum`,
 * and `@constant` summaries.
 *
 * @param astNodes - TypeScript nodes returned by `openapi-typescript`.
 *
 * @returns Nothing; the supplied nodes receive normalized synthetic comments.
 *
 * @throws {TypeError} When the generator does not return an array of nodes.
 *
 * @throws {Error} When generated documentation has no meaningful prose.
 *
 */
export function normalizeGeneratedDocumentation(astNodes) {
  if (!Array.isArray(astNodes)) {
    throw new TypeError("Expected the OpenAPI generator to return AST nodes.");
  }

  /**
   * Converts one generator comment into human-readable documentation lines.
   *
   * @remarks
   * The normalized description remains attached to its original TypeScript AST
   * node, while machine-readable schema constraints stay in OpenAPI.
   *
   * @param comment - Synthetic comment attached by `openapi-typescript`.
   *
   * @returns The same comment metadata with normalized prose.
   *
   * @throws {Error} When the comment contains no meaningful descriptive prose.
   *
   */
  function normalizeComment(comment) {
    const lines = comment.text.split(/\r?\n/).map((line) => {
      const trimmedLine = line.trim();
      return trimmedLine.startsWith("*")
        ? trimmedLine.slice(1).trim()
        : trimmedLine;
    });
    const normalizedLines = [];

    for (const line of lines) {
      if (line === "" || line.startsWith("Format: ")) {
        continue;
      }

      if (line.startsWith("@enum ") || line === "@constant") {
        continue;
      }

      if (line.startsWith("@description ")) {
        normalizedLines.push(line.slice("@description ".length).trim());
        continue;
      }

      normalizedLines.push(line);
    }

    const proseLines = normalizedLines.filter(
      (line) => line !== "" && !line.startsWith("@"),
    );
    const hasMeaningfulProse = proseLines.some(
      (line) => !isKnownLowInformationDescription(line),
    );

    if (!hasMeaningfulProse) {
      throw new Error(
        "OpenAPI generated a comment without a meaningful description.",
      );
    }

    const normalizedText = normalizedLines
      .map((line) => ` * ${line}`)
      .join("\n");

    return {
      ...comment,
      text: `*\n${normalizedText}\n `,
    };
  }

  /**
   * Visits generated declarations and normalizes their attached comments.
   *
   * @remarks
   * TypeScript's AST traversal preserves declaration structure and type nodes.
   *
   * @param node - Generated declaration or member node to inspect.
   *
   * @returns Nothing; descendant nodes are visited in place.
   *
   */
  function visit(node) {
    const comments = ts.getSyntheticLeadingComments(node);

    if (comments !== undefined && comments.length > 0) {
      ts.setSyntheticLeadingComments(node, comments.map(normalizeComment));
    }

    ts.forEachChild(node, visit);
  }

  for (const node of astNodes) {
    visit(node);
  }
}

/**
 * Generator descriptions that do not explain a declaration's meaning.
 *
 * @remarks
 * Exact phrases are rejected without imposing arbitrary length thresholds.
 *
 */
const lowInformationDescriptions = new Set([
  "constructor",
  "description",
  "description pending",
  "envelope status",
  "fixme",
  "get the value",
  "gets the value",
  "handle error",
  "handle the error",
  "initialize the variables",
  "initialize variables",
  "placeholder",
  "returns result",
  "returns the result",
  "the result",
  "tbd",
  "todo",
  "validate input",
  "validate the input",
]);

/**
 * Checks a generated description against known low-information phrases.
 *
 * @remarks
 * This finite phrase list catches common metadata and placeholder summaries
 * without treating arbitrary prose length as a quality signal.
 *
 * @param description - Human-readable line emitted from an OpenAPI description.
 *
 * @returns Whether the line is only a known placeholder or declaration label.
 *
 */
function isKnownLowInformationDescription(description) {
  const normalizedDescription = description
    .trim()
    .toLocaleLowerCase()
    .replace(/[.!?]+$/u, "")
    .trimEnd();

  return lowInformationDescriptions.has(normalizedDescription);
}

/**
 * Generates normalized TypeScript declarations from one parsed OpenAPI document.
 *
 * @remarks
 * The TypeScript AST hook changes comments only; schema constraints and
 * generated type nodes remain owned by `openapi-typescript`.
 *
 * @param document - Parsed canonical OpenAPI document.
 *
 * @returns Deterministic generated TypeScript source.
 *
 * @throws {Error} When OpenAPI generation or documentation normalization fails.
 *
 */
export async function generateOpenApiTypes(document) {
  const astNodes = await openapiTS(document);

  normalizeGeneratedDocumentation(astNodes);

  return astToString(astNodes);
}

/**
 * Regenerates or checks the checked-in OpenAPI TypeScript artifact.
 *
 * @remarks
 * `--check` compares the complete generated source without modifying the
 * working tree, making the output reproducible in CI and local validation.
 *
 * @returns Nothing; generation writes the artifact or reports stale output.
 *
 * @throws {Error} When the canonical schema is invalid or checked-in output is stale.
 *
 */
async function main() {
  const schemaSource = await readFile(
    "../../../contracts/openapi/envelopes.yaml",
    "utf8",
  );
  const document = parse(schemaSource);
  const generatedSource = await generateOpenApiTypes(document);
  const checkOnly = process.argv.includes("--check");
  const generatedFile = await open(
    "src/generated/envelopes.generated.ts",
    checkOnly ? "r" : "w",
  );

  try {
    if (checkOnly) {
      const existingSource = await generatedFile.readFile("utf8");

      if (existingSource !== generatedSource) {
        throw new Error(
          "Generated OpenAPI types are stale. Run the contracts generate command.",
        );
      }

      return;
    }

    await generatedFile.writeFile(generatedSource);
  } finally {
    await generatedFile.close();
  }
}

if (process.argv[1] !== undefined) {
  const isInvokedDirectly =
    fileURLToPath(import.meta.url) === resolve(process.argv[1]);

  if (isInvokedDirectly) {
    await main();
  }
}
