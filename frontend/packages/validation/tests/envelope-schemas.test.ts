import { describe, expect, it } from "vitest";

import { envelopeStatuses, ErrorCodes } from "@nexsignvault/contracts";

import { createZodValidator } from "@/adapters/zod/zod-validator.js";
import {
  createEnvelopeRequestSchema,
  createdEnvelopeResponseSchema,
  envelopeCollectionSchema,
  listEnvelopesQuerySchema,
} from "@/envelopes/envelope-schemas.js";
import {
  clientProblemDetailsSchema,
  problemDetailsSchema,
} from "@/problem-details/problem-details-schemas.js";
import { workspaceIdSchema } from "@/workspace/workspace-id.js";

/**
 * Shared timestamp for the schema-valid envelope fixture.
 *
 * @remarks
 * Both creation and update timestamps use the same valid ISO instant.
 *
 */
const VALID_ENVELOPE_TIMESTAMP = "2025-01-08T10:00:00.000Z";
/**
 * Stable request-field names used by validation issue assertions.
 *
 * @remarks
 * Shared names keep table-driven cases aligned with the API's field contract.
 *
 */
const TITLE_FIELD = "title";
/**
 * Request field identifying the envelope recipient's email address.
 *
 * @remarks
 * Validation cases use the value when asserting field-specific issues.
 *
 */
const RECIPIENT_EMAIL_FIELD = "recipientEmail";
/**
 * Valid recipient address reused across table-driven request cases.
 *
 * @remarks
 * These cases vary the title or recipient value while keeping this field valid.
 *
 */
const VALID_REQUEST_EMAIL = "person@example.test";
/**
 * Valid envelope fixture reused by collection validation scenarios.
 *
 * @remarks
 * Tests override individual fields when asserting rejection behavior.
 *
 */
const VALID_ENVELOPE = {
  id: "NX-2025-084",
  title: "Services agreement",
  recipientEmail: "mariana.costa@example.test",
  status: envelopeStatuses.awaitingSignature,
  createdAt: VALID_ENVELOPE_TIMESTAMP,
  updatedAt: VALID_ENVELOPE_TIMESTAMP,
};

describe("create envelope request validation", () => {
  const validator = createZodValidator(createEnvelopeRequestSchema);

  it("trims valid fields", () => {
    expect(
      validator.validate({
        title: "  Agreement  ",
        recipientEmail: `  ${VALID_REQUEST_EMAIL}  `,
      }),
    ).toEqual({
      success: true,
      data: { title: "Agreement", recipientEmail: VALID_REQUEST_EMAIL },
    });
  });

  it.each([
    [{}, TITLE_FIELD, ErrorCodes.RequiredField],
    [
      { title: 42, recipientEmail: VALID_REQUEST_EMAIL },
      TITLE_FIELD,
      ErrorCodes.InvalidValue,
    ],
    [
      { title: "   ", recipientEmail: VALID_REQUEST_EMAIL },
      TITLE_FIELD,
      ErrorCodes.RequiredField,
    ],
    [
      { title: "ab", recipientEmail: VALID_REQUEST_EMAIL },
      TITLE_FIELD,
      ErrorCodes.MinLength,
    ],
    [{ title: "Agreement" }, RECIPIENT_EMAIL_FIELD, ErrorCodes.RequiredField],
    [
      { title: "Agreement", recipientEmail: 42 },
      RECIPIENT_EMAIL_FIELD,
      ErrorCodes.InvalidValue,
    ],
    [
      { title: "Agreement", recipientEmail: "invalid" },
      RECIPIENT_EMAIL_FIELD,
      ErrorCodes.InvalidEmail,
    ],
  ])("returns the configured issue for %o", (input, field, errorCode) => {
    const result = validator.validate(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({ field, errorCode }),
      );
    }
  });
});

describe("other envelope schemas", () => {
  it("validates the draft create response and workspace identifier", () => {
    const { updatedAt, ...created } = VALID_ENVELOPE;
    expect(updatedAt).toBe(VALID_ENVELOPE_TIMESTAMP);
    const draft = { ...created, status: "draft" };
    expect(createdEnvelopeResponseSchema.safeParse(draft).success).toBe(true);
    expect(
      createdEnvelopeResponseSchema.safeParse({ ...draft, status: "completed" })
        .success,
    ).toBe(false);
    expect(workspaceIdSchema.parse("  workspace  ")).toBe("workspace");
    expect(workspaceIdSchema.safeParse("   ").success).toBe(false);
  });

  it("allows future error codes only in client problem details", () => {
    const problem = {
      type: "about:blank",
      title: "Invalid",
      status: 422,
      errorCode: "FUTURE_CODE",
      errors: [
        { field: TITLE_FIELD, errorCode: "FUTURE_CODE", params: { min: 3 } },
      ],
    };
    expect(clientProblemDetailsSchema.safeParse(problem).success).toBe(true);
    expect(problemDetailsSchema.safeParse(problem).success).toBe(false);
    expect(
      problemDetailsSchema.safeParse({
        ...problem,
        errorCode: ErrorCodes.InvalidValue,
        errors: [],
      }).success,
    ).toBe(true);
  });
});

describe("envelope list request validation", () => {
  it("applies OpenAPI defaults before use-case execution", () => {
    const result = listEnvelopesQuerySchema.safeParse({});

    expect(result).toEqual({
      success: true,
      data: {
        status: ["all"],
        page: 1,
        pageSize: 25,
        sortBy: "updatedAt",
        sortOrder: "desc",
      },
    });
  });

  it("normalizes repeated statuses and rejects ambiguous aggregate selections", () => {
    expect(
      listEnvelopesQuerySchema.parse({
        status: ["completed", "draft"],
      }).status,
    ).toEqual(["completed", "draft"]);
    expect(
      listEnvelopesQuerySchema.safeParse({
        status: ["completed", "completed"],
      }).success,
    ).toBe(false);
    expect(
      listEnvelopesQuerySchema.safeParse({
        status: ["all", "draft"],
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported filters, sort fields, and page sizes", () => {
    const result = listEnvelopesQuerySchema.safeParse({
      status: "archived",
      pageSize: "101",
      sortBy: "recipient",
    });

    expect(result.success).toBe(false);
    expect(
      listEnvelopesQuerySchema.safeParse({ page: "9007199254740992" }).success,
    ).toBe(false);
  });
});

describe("envelope list response validation", () => {
  it("accepts a validated page and workspace summary", () => {
    const result = envelopeCollectionSchema.safeParse({
      items: [VALID_ENVELOPE],
      page: 1,
      pageSize: 25,
      totalItems: 1,
      totalPages: 1,
      summary: { total: 1, inProgress: 1, completed: 0, draft: 0 },
    });

    expect(result.success).toBe(true);
  });

  it("rejects unknown status values and inconsistent record fields", () => {
    const result = envelopeCollectionSchema.safeParse({
      items: [{ ...VALID_ENVELOPE, status: "translated status" }],
      page: 1,
      pageSize: 25,
      totalItems: 1,
      totalPages: 1,
      summary: { total: 1, inProgress: 1, completed: 0, draft: 0 },
    });

    expect(result.success).toBe(false);
  });
});
