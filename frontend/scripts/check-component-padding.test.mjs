import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * Root stylesheet source inspected by the component padding contract tests.
 *
 * @remarks
 * Reading the committed stylesheet once lets each test assert the exact CSS
 * declarations that protect internal component padding.
 *
 */
const stylesheet = readFileSync("src/styles.css", "utf8");
/**
 * Shared declaration asserting truncated single-line component text.
 *
 * @remarks
 * Both switcher labels and option labels must clip overflowing text.
 *
 */
const ellipsisDeclaration = "text-overflow: ellipsis;";
/**
 * Shared declaration asserting list containers remove outer padding.
 *
 * @remarks
 * Attention and activity list containers defer spacing to their items.
 *
 */
const zeroPaddingDeclaration = "padding: 0;";
/**
 * Shared declaration asserting horizontal padding for list rows.
 *
 * @remarks
 * Loaded rows and placeholder rows must share the same horizontal padding.
 *
 */
const rowPaddingDeclaration = "padding: var(--nex-space-1) var(--nex-space-5);";

/**
 * Skips CSS whitespace characters from a starting index.
 *
 * @remarks
 * Used to find the opening brace that follows a selector.
 *
 * @param source - Complete stylesheet source.
 *
 * @param startIndex - Index to begin scanning from.
 *
 * @returns Index of the first non-whitespace character.
 *
 */
function skipWhitespace(source, startIndex) {
  let cursor = startIndex;
  while (/\s/u.test(source[cursor] ?? "")) {
    cursor += 1;
  }
  return cursor;
}

/**
 * Extracts a brace-delimited block starting at an opening brace.
 *
 * @remarks
 * Only simple non-nested blocks are accepted so a mismatched brace cannot
 * absorb unrelated rules.
 *
 * @param source - Complete stylesheet source.
 *
 * @param openBraceIndex - Index of the opening brace character.
 *
 * @returns The block text including braces, or an empty string when invalid.
 *
 */
function readRuleBlock(source, openBraceIndex) {
  const end = source.indexOf("}", openBraceIndex);
  if (end === -1) return "";
  const body = source.slice(openBraceIndex + 1, end);
  return body.includes("{") ? "" : source.slice(openBraceIndex, end + 1);
}

/**
 * Extracts the first top-level CSS rule block matching a selector.
 *
 * @remarks
 * The selector is matched as literal text and the block body stops at the first
 * closing brace, mirroring the simple non-nested rules in the stylesheet.
 *
 * @param selector - Selector text to locate in the stylesheet.
 *
 * @returns The matching rule text, or an empty string when absent.
 *
 */
function findRule(selector) {
  let searchFrom = 0;
  while (searchFrom < stylesheet.length) {
    const index = stylesheet.indexOf(selector, searchFrom);
    if (index === -1) return "";
    const openBraceIndex = skipWhitespace(stylesheet, index + selector.length);
    if (stylesheet[openBraceIndex] === "{") {
      const block = readRuleBlock(stylesheet, openBraceIndex);
      if (block.length > 0) return selector + block;
    }
    searchFrom = index + 1;
  }
  return "";
}

describe("component internal padding contract", () => {
  it("gives the profile switcher token boundary padding and stable action space", () => {
    const profileSwitcher = findRule(".profile-switcher");
    expect(profileSwitcher).toContain(
      "padding: var(--nex-space-2) var(--nex-space-3);",
    );
    expect(profileSwitcher).not.toContain("var(--nex-space-1)");
    expect(findRule(".profile-switcher > svg")).toContain("flex: 0 0 auto;");
  });

  it("truncates long switcher and option text without duplicating spacing", () => {
    const switcherCopy = findRule(
      ".workspace-copy small,\n.profile-copy small",
    );
    expect(switcherCopy).toContain(ellipsisDeclaration);
    expect(switcherCopy).toContain("white-space: nowrap;");
    expect(findRule(".workspace-copy,\n.profile-copy")).not.toContain(
      "padding-left",
    );
    expect(findRule(".workspace-switcher")).toContain(
      "gap: var(--nex-space-2);",
    );
    expect(
      findRule(".workspace-option strong,\n.workspace-option small"),
    ).toContain(ellipsisDeclaration);
  });

  it("keeps attention and activity row padding aligned across loaded and placeholder states", () => {
    expect(findRule(".attention-list")).toContain(zeroPaddingDeclaration);
    expect(findRule(".attention-item")).toContain(rowPaddingDeclaration);
    expect(findRule(".activity-list")).toContain(zeroPaddingDeclaration);
    expect(findRule(".activity-item")).toContain(rowPaddingDeclaration);
    expect(stylesheet).toContain(
      ".attention-item,\n  .activity-item {\n    padding-inline: var(--nex-space-4);",
    );
  });
});
