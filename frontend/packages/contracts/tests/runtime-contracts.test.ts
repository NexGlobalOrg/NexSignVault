import { describe, expect, it } from "vitest";

import {
  EnvelopeIdentifierPattern,
  NonWhitespacePattern,
} from "@nexsignvault/contracts/envelope-constraints";
import { envelopeListConstraints } from "@nexsignvault/contracts/envelope-list-constraints";
import {
  envelopeStatuses,
  inProgressEnvelopeStatuses,
} from "@nexsignvault/contracts/envelope-statuses";
import { ErrorCodes, errorCodeCatalog } from "@nexsignvault/contracts/errors";
import { globalSearchConstraints } from "@nexsignvault/contracts/global-search-constraints";

describe("runtime contract exports", () => {
  it("recognizes canonical identifiers and nonblank text", () => {
    expect(EnvelopeIdentifierPattern.test("NX-2025-001")).toBe(true);
    expect(EnvelopeIdentifierPattern.test("NX-2025-01")).toBe(false);
    expect(NonWhitespacePattern.test(" \n ")).toBe(false);
    expect(NonWhitespacePattern.test(" x ")).toBe(true);
  });

  it("classifies only active lifecycle statuses as in progress", () => {
    expect(inProgressEnvelopeStatuses).toEqual([
      envelopeStatuses.awaitingSignature,
      envelopeStatuses.expiringSoon,
      envelopeStatuses.inReview,
    ]);
    expect(inProgressEnvelopeStatuses).not.toContain(
      envelopeStatuses.completed,
    );
    expect(inProgressEnvelopeStatuses).not.toContain(envelopeStatuses.draft);
  });

  it("exposes coherent query limits and error parameter definitions", () => {
    expect(envelopeListConstraints.defaultPageSize).toBeLessThanOrEqual(
      envelopeListConstraints.maximumPageSize,
    );
    expect(globalSearchConstraints.defaultResultLimit).toBeLessThanOrEqual(
      globalSearchConstraints.maximumResultLimit,
    );
    expect(errorCodeCatalog[ErrorCodes.MinLength].params).toEqual({
      min: "number",
    });
    expect(Object.keys(errorCodeCatalog).sort()).toEqual(
      Object.values(ErrorCodes).sort(),
    );
  });
});
