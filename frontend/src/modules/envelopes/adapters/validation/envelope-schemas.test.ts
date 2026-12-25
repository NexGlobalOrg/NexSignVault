import { describe, expect, it } from "vitest";

import { EnvelopeConstraints, ErrorCodes } from "@nexsignvault/contracts";
import type { ValidationResult } from "@nexsignvault/validation";
import { createZodValidator } from "@nexsignvault/validation/zod";

import {
  createEnvelopeRequestSchema,
  envelopeResponseSchema,
  type CreateEnvelopeRequest,
  type EnvelopeResponse,
} from "@/modules/envelopes/adapters/validation/schemas/envelope-schemas.js";

/**
 * Validator used to test create-envelope request normalization and constraints.
 *
 * @remarks
 * It shares the production schema while exposing provider-neutral results.
 *
 */
const validateCreateEnvelopeRequest = createZodValidator(
  createEnvelopeRequestSchema,
);
/**
 * Validator used to test API envelope response payloads.
 *
 * @remarks
 * Its output is asserted against the schema's inferred response type.
 *
 */
const validateEnvelopeResponse = createZodValidator(envelopeResponseSchema);
/**
 * Valid title reused by request-schema test cases.
 *
 * @remarks
 * The value satisfies the shared minimum and maximum title constraints.
 *
 */
const VALID_TITLE = "Services agreement";
/**
 * Valid recipient address reused by request and response test cases.
 *
 * @remarks
 * Tests vary the surrounding payload while keeping this email valid.
 *
 */
const VALID_EMAIL = "person@example.com";

describe("createEnvelopeRequestSchema normalization", () => {
  it("normalizes valid title and recipient email input", () => {
    const result: ValidationResult<CreateEnvelopeRequest> =
      validateCreateEnvelopeRequest.validate({
        title: `  ${VALID_TITLE}  `,
        recipientEmail: ` ${VALID_EMAIL} `,
      });

    expect(result).toEqual({
      success: true,
      data: { title: VALID_TITLE, recipientEmail: VALID_EMAIL },
    });
  });
});

describe("createEnvelopeRequestSchema required fields", () => {
  it("rejects missing and whitespace-only values", () => {
    const result: ValidationResult<CreateEnvelopeRequest> =
      validateCreateEnvelopeRequest.validate({
        title: "   ",
        recipientEmail: "",
      });

    expect(result.success).toBe(false);
    const isResultFailure = !result.success;
    if (isResultFailure) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          field: "title",
          errorCode: ErrorCodes.RequiredField,
        }),
      );
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          field: "recipientEmail",
          errorCode: ErrorCodes.RequiredField,
        }),
      );
    }
  });
});

describe("createEnvelopeRequestSchema boundaries", () => {
  it("enforces title boundaries and rejects unexpected properties", () => {
    const minimumTitle = "A".repeat(EnvelopeConstraints.MinimumTitleLength);
    const maximumTitle = "A".repeat(EnvelopeConstraints.MaximumTitleLength);
    const validMinimum = validateCreateEnvelopeRequest.validate({
      title: minimumTitle,
      recipientEmail: VALID_EMAIL,
    });
    const validMaximum = validateCreateEnvelopeRequest.validate({
      title: maximumTitle,
      recipientEmail: VALID_EMAIL,
    });
    const invalid = validateCreateEnvelopeRequest.validate({
      title: `${maximumTitle}A`,
      recipientEmail: VALID_EMAIL,
      unexpected: true,
    });

    expect(validMinimum.success).toBe(true);
    expect(validMaximum.success).toBe(true);
    expect(invalid.success).toBe(false);
    const isInvalidRequest = !invalid.success;
    if (isInvalidRequest) {
      expect(invalid.issues).toContainEqual(
        expect.objectContaining({
          field: "title",
          errorCode: ErrorCodes.MaxLength,
        }),
      );
      expect(invalid.issues).toContainEqual(
        expect.objectContaining({
          field: "$",
          errorCode: ErrorCodes.InvalidValue,
        }),
      );
    }
  });
});

describe("envelopeResponseSchema", () => {
  it("rejects malformed response payloads", () => {
    const result: ValidationResult<EnvelopeResponse> =
      validateEnvelopeResponse.validate({
        id: "invalid-id",
        title: VALID_TITLE,
        recipientEmail: VALID_EMAIL,
        status: "draft",
        createdAt: "not-a-date",
      });

    expect(result.success).toBe(false);
    const isResponseInvalid = !result.success;
    if (isResponseInvalid) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          field: "id",
          errorCode: ErrorCodes.InvalidValue,
        }),
      );
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          field: "createdAt",
          errorCode: ErrorCodes.InvalidValue,
        }),
      );
    }
  });
});
