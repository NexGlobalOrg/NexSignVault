import { expect, it } from "vitest";

import { validateEnvelopeResponse } from "@/modules/envelopes/adapters/validation/validators/envelope-validators.js";

it("accepts a valid draft response and rejects an unknown response property", () => {
  const response = {
    createdAt: "2026-12-24T00:00:00.000Z",
    id: "NX-2025-084",
    recipientEmail: "person@example.com",
    status: "draft",
    title: "Services agreement",
  };

  expect(validateEnvelopeResponse.validate(response)).toEqual({
    success: true,
    data: response,
  });
  expect(
    validateEnvelopeResponse.validate({ ...response, internalNote: "private" })
      .success,
  ).toBe(false);
});
