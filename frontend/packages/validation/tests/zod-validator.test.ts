import { describe, expect, it } from "vitest";
import { z } from "zod";

import { ErrorCodes } from "@nexsignvault/contracts";

import { createZodValidator } from "@/adapters/zod/zod-validator.js";

describe("createZodValidator", () => {
  it("returns transformed schema output for valid input", () => {
    const schema = z.strictObject({
      title: z.string().trim().min(3),
    });
    const validator = createZodValidator(schema);

    expect(validator.validate({ title: "  Contract  " })).toEqual({
      success: true,
      data: { title: "Contract" },
    });
  });

  it("maps structural issues without exposing provider messages", () => {
    const schema = z.strictObject({
      title: z.string().min(3),
    });
    const validator = createZodValidator(schema);
    const result = validator.validate({ title: "A", unexpected: true });

    const isValidationSuccessful = result.success;
    expect(isValidationSuccessful).toBe(false);
    if (!isValidationSuccessful) {
      expect(result.issues).toEqual(
        expect.arrayContaining([
          {
            field: "title",
            errorCode: ErrorCodes.MinLength,
            params: { min: 3 },
          },
          {
            field: "$",
            errorCode: ErrorCodes.InvalidValue,
          },
        ]),
      );
      expect(result.issues).not.toContainEqual(
        expect.objectContaining({ message: expect.any(String) }),
      );
    }
  });

  it("maps email, other formats, lengths and numeric bounds", () => {
    const validator = createZodValidator(
      z.object({
        email: z.email(),
        url: z.url(),
        text: z.string().max(2),
        low: z.number().min(2),
        high: z.number().max(2),
        missing: z.string(),
      }),
    );

    expect(
      validator.validate({
        email: "bad",
        url: "bad",
        text: "long",
        low: 1,
        high: 3,
      }),
    ).toEqual({
      success: false,
      issues: expect.arrayContaining([
        { field: "email", errorCode: ErrorCodes.InvalidEmail },
        { field: "url", errorCode: ErrorCodes.InvalidValue },
        { field: "text", errorCode: ErrorCodes.MaxLength, params: { max: 2 } },
        { field: "low", errorCode: ErrorCodes.InvalidValue },
        { field: "high", errorCode: ErrorCodes.InvalidValue },
        { field: "missing", errorCode: ErrorCodes.RequiredField },
      ]),
    });
  });

  it("honors configured codes and formats nested array paths", () => {
    const validator = createZodValidator(
      z.object({
        items: z.array(
          z.object({
            name: z.string().min(3, { error: ErrorCodes.RequiredField }),
          }),
        ),
      }),
    );

    expect(validator.validate({ items: [{ name: "" }] })).toEqual({
      success: false,
      issues: [{ field: "items[0].name", errorCode: ErrorCodes.RequiredField }],
    });
  });
});
