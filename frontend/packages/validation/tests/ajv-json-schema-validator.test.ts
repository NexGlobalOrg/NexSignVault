import { describe, expect, it } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";

import { AjvJsonSchemaValidator } from "@/adapters/json-schema/ajv-json-schema-validator.js";
import type { JsonSchemaDefinition } from "@/contracts/json-schema-validator.js";

describe("AjvJsonSchemaValidator", () => {
  const validator = new AjvJsonSchemaValidator();
  const schema: JsonSchemaDefinition = {
    type: "object",
    additionalProperties: false,
    required: ["title"],
    properties: {
      title: { type: "string", minLength: 3 },
    },
  };

  it("accepts data conforming to a dynamic schema", () => {
    const result = validator.validate(schema, { title: "Contract" });
    const isValidationSuccessful = result.success;

    expect(isValidationSuccessful).toBe(true);
    if (isValidationSuccessful) {
      expect(result.data).toEqual({ title: "Contract" });
    }
  });

  it("reports size and unexpected-property issues", () => {
    const result = validator.validate(schema, {
      title: "A",
      extra: true,
    });
    const isValidationSuccessful = result.success;

    expect(isValidationSuccessful).toBe(false);
    if (!isValidationSuccessful) {
      expect(result.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "title",
            errorCode: ErrorCodes.MinLength,
            params: { min: 3 },
          }),
          expect.objectContaining({
            field: "extra",
            errorCode: ErrorCodes.InvalidValue,
          }),
        ]),
      );
    }
  });

  it("associates missing required fields with their field path", () => {
    const result = validator.validate(schema, {});
    const isValidationSuccessful = result.success;

    expect(isValidationSuccessful).toBe(false);
    if (!isValidationSuccessful) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          field: "title",
          errorCode: ErrorCodes.RequiredField,
        }),
      );
    }
  });

  it("surfaces invalid schemas instead of accepting data", () => {
    const invalidSchema: JsonSchemaDefinition = {
      type: "invalid",
    };

    expect(() => validator.validate(invalidSchema, {})).toThrow();
  });

  it("normalizes formats, maximum lengths, and nested JSON Pointer paths", () => {
    const result = validator.validate(
      {
        type: "object",
        properties: {
          "a/b~c": {
            type: "object",
            additionalProperties: false,
            required: ["missing"],
            properties: {
              missing: { type: "string" },
              email: { type: "string", format: "email" },
              url: { type: "string", format: "uri" },
              text: { type: "string", maxLength: 2 },
            },
          },
        },
      },
      {
        "a/b~c": {
          email: "not-an-email",
          url: "not-a-uri",
          text: "long",
          extra: true,
        },
      },
    );

    expect(result).toEqual({
      success: false,
      issues: expect.arrayContaining([
        { field: "a/b~c.missing", errorCode: ErrorCodes.RequiredField },
        { field: "a/b~c.extra", errorCode: ErrorCodes.InvalidValue },
        { field: "a/b~c.email", errorCode: ErrorCodes.InvalidEmail },
        { field: "a/b~c.url", errorCode: ErrorCodes.InvalidValue },
        {
          field: "a/b~c.text",
          errorCode: ErrorCodes.MaxLength,
          params: { max: 2 },
        },
      ]),
    });
  });

  it("uses the root path for root-level errors", () => {
    expect(validator.validate({ type: "string" }, 1)).toEqual({
      success: false,
      issues: [{ field: "$", errorCode: ErrorCodes.InvalidValue }],
    });
  });
});
