import postcss from "postcss";
import { describe, expect, it } from "vitest";

import { findThemeSpecificStyles } from "#scripts/design/semantic-color-stylelint-plugin.mjs";
import {
  findHardcodedCssColors,
  findUndefinedNexColorTokens,
} from "#scripts/design/validate-css-semantic-colors.mjs";

describe("findHardcodedCssColors", () => {
  it("finds direct colors in declaration values", () => {
    const source = [
      ".card {",
      "  color: #fff;",
      "  background-color: rgb(20 30 40);",
      "  border-color: rebeccapurple;",
      "}",
    ].join("\n");

    expect(findHardcodedCssColors(source)).toEqual([
      { color: "#fff", line: 2, propertyName: "color" },
      { color: "rgb(20 30 40)", line: 3, propertyName: "background-color" },
      { color: "rebeccapurple", line: 4, propertyName: "border-color" },
    ]);
  });

  it("ignores colors in comments, selectors, and quoted content", () => {
    const source = [
      "/* #fff in documentation is not a declaration. */",
      ".color-#fff::before {",
      '  content: "#fff";',
      '  background-image: url("image-#fff.svg");',
      "  color: var(--nex-color-text-primary);",
      "}",
    ].join("\n");

    expect(findHardcodedCssColors(source)).toEqual([]);
  });

  it("finds modern color functions and named colors", () => {
    const source =
      ".panel { outline-color: oklch(0.7 0.1 30); color: orange; }";

    expect(findHardcodedCssColors(source)).toEqual([
      { color: "oklch(0.7 0.1 30)", line: 1, propertyName: "outline-color" },
      { color: "orange", line: 1, propertyName: "color" },
    ]);
  });
});

describe("findUndefinedNexColorTokens", () => {
  const knownToken = "--nex-color-text-primary";

  it("finds unresolved semantic color tokens in declarations", () => {
    const unknownToken = "--nex-color-unknown";

    expect(
      findUndefinedNexColorTokens(`.panel { color: var(${unknownToken}); }`, [
        knownToken,
      ]),
    ).toEqual([unknownToken]);
  });

  it("ignores known tokens and references in comments or strings", () => {
    const source = [
      "/* var(--nex-color-comment) */",
      '.panel::before { content: "var(--nex-color-string)"; }',
      `.panel { color: var(${knownToken}); }`,
    ].join("\n");

    expect(findUndefinedNexColorTokens(source, [knownToken])).toEqual([]);
  });
});

describe("findThemeSpecificStyles", () => {
  it("flags theme selectors and color-scheme media without flagging motion settings", () => {
    const root = postcss.parse(
      [
        "@media (prefers-color-scheme: dark) { .button { color: red; } }",
        '[data-nex-theme="dark"] .button { color: red; }',
        "@media (prefers-reduced-motion: reduce) { .button { transition: none; } }",
      ].join("\n"),
    );

    expect(
      findThemeSpecificStyles(root).map((node) => node.source?.start?.line),
    ).toEqual([1, 2]);
  });
});
