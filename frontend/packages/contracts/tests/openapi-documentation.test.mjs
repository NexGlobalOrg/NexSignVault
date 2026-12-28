import ts from "typescript";
import { describe, expect, it } from "vitest";

import { normalizeGeneratedDocumentation } from "#scripts/generate-openapi-types.mjs";

/**
 * Creates a synthetic property and its owning interface for AST transformation.
 *
 * @remarks
 * The comment text is attached as a synthetic trivia node to exercise the
 * generator's deterministic documentation cleanup without writing files.
 *
 * @param text - JSDoc body to attach to the property declaration.
 *
 * @returns The property and parent declarations passed to the transformer.
 *
 */
function declarationWithComment(text) {
  const member = ts.factory.createPropertySignature(
    undefined,
    "title",
    undefined,
    ts.factory.createKeywordTypeNode(ts.SyntaxKind.StringKeyword),
  );
  ts.addSyntheticLeadingComment(
    member,
    ts.SyntaxKind.MultiLineCommentTrivia,
    text,
    true,
  );
  return {
    member,
    parent: ts.factory.createInterfaceDeclaration(
      undefined,
      "Envelope",
      undefined,
      undefined,
      [member],
    ),
  };
}

describe("generated documentation normalization", () => {
  it("normalizes nested comments while retaining prose and meaningful tags", () => {
    const { member, parent } = declarationWithComment(
      "*\r\n * @description The envelope title.\r\n * Format: string\r\n * @enum values\r\n * @constant\r\n * @example Agreement\r\n * More details.\r\n ",
    );

    normalizeGeneratedDocumentation([parent]);

    expect(ts.getSyntheticLeadingComments(member)?.[0]?.text).toBe(
      "*\n * The envelope title.\n * @example Agreement\n * More details.\n ",
    );
  });

  it.each([
    "*\n * Format: email\n * @enum values\n * @constant\n ",
    "*\n * @description TODO!!!\n ",
    "*\n * @example example\n ",
  ])("rejects comments without meaningful prose: %s", (text) => {
    const { parent } = declarationWithComment(text);
    expect(() => normalizeGeneratedDocumentation([parent])).toThrow(
      "without a meaningful description",
    );
  });

  it("rejects a non-array generator result", () => {
    expect(() => normalizeGeneratedDocumentation(null)).toThrow(TypeError);
  });
});
