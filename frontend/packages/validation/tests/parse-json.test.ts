import { describe, expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";

import { parseJson } from "@/adapters/json/parse-json.js";

describe("parseJson", () => {
  it("returns parsed content as unknown", () => {
    expect(parseJson('{"value":true}')).toEqual({
      success: true,
      data: { value: true },
    });
  });

  it("reports malformed JSON as a structured issue", () => {
    expect(parseJson("{")).toEqual({
      success: false,
      issues: [
        {
          field: "$",
          errorCode: ErrorCodes.InvalidJson,
        },
      ],
    });
  });

  it("propagates unexpected parsing errors", () => {
    const error = new Error("unexpected");
    const parse = vi.spyOn(JSON, "parse").mockImplementation(() => {
      throw error;
    });
    try {
      expect(() => parseJson("{}")).toThrow(error);
    } finally {
      parse.mockRestore();
    }
  });
});
