import { afterEach, expect, it, vi } from "vitest";

import * as contracts from "@nexsignvault/contracts";

import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  getResponseMediaType,
  normalizeApiProblem,
  normalizeApiTransportError,
} from "@/shared/http/api-response.js";

/**
 * Problem type identifying a workspace access failure.
 *
 * @remarks Both workspace error scenarios use the same problem identity.
 *
 */
const WORKSPACE_PROBLEM_TYPE =
  "urn:nexsignvault:problem:workspace-access-denied";
/**
 * Public title supplied with the workspace problem fixtures.
 *
 * @remarks Raw problem text must not affect normalized failures.
 *
 */
const WORKSPACE_PROBLEM_TITLE = "Workspace unavailable";
/**
 * Shared Problem Details identity used by validation-code fixtures.
 *
 * @remarks
 * Reusing stable metadata keeps the contract-focused payloads consistent.
 *
 */
const VALIDATION_PROBLEM_TYPE = "urn:nexsignvault:problem:validation-failed";
/**
 * Public Problem Details title used by validation-code fixtures.
 *
 * @remarks Raw text is accepted as protocol metadata, not surfaced in failures.
 *
 */
const VALIDATION_PROBLEM_TITLE = "Validation failed";
/**
 * Console message emitted for an unexpected API transport failure.
 *
 * @remarks Tests assert that diagnostics do not include raw exception details.
 *
 */
const UNEXPECTED_TRANSPORT_FAILURE_MESSAGE =
  "Unexpected envelope API transport failure.";
/**
 * Contract module mocked to exercise catalog-supported string parameters.
 *
 * @remarks
 * The current catalog uses numbers only, while its declared types allow strings.
 *
 */
const CONTRACTS_MODULE_ID = "@nexsignvault/contracts";

afterEach(() => {
  vi.restoreAllMocks();
});

it("normalizes response media types independently of parameters and case", () => {
  const response = new Response(null, {
    headers: { ["Content-Type"]: " APPLICATION/JSON; Charset=UTF-8 " },
  });

  expect(getResponseMediaType(response)).toBe("application/json");
});

it("returns an empty media type when the response has no content type", () => {
  expect(getResponseMediaType(new Response(null))).toBe("");
});

it("rejects malformed Problem Details and a status that differs from the response", () => {
  const response = new Response(null, { status: 422 });

  expect(normalizeApiProblem(response, null)).toEqual({
    errorCode: frontendErrorCodes.invalidApiResponse,
    fieldErrors: [],
  });
  expect(
    normalizeApiProblem(response, {
      type: VALIDATION_PROBLEM_TYPE,
      title: VALIDATION_PROBLEM_TITLE,
      status: 400,
      errorCode: contracts.ErrorCodes.MinLength,
    }),
  ).toEqual({
    errorCode: frontendErrorCodes.invalidApiResponse,
    fieldErrors: [],
  });
});

it("accepts known problem codes and validated field parameters", () => {
  const response = new Response(null, { status: 422 });

  expect(
    normalizeApiProblem(response, {
      type: VALIDATION_PROBLEM_TYPE,
      title: VALIDATION_PROBLEM_TITLE,
      status: response.status,
      errorCode: contracts.ErrorCodes.ValidationFailed,
      errors: [
        { field: "email", errorCode: contracts.ErrorCodes.InvalidEmail },
        {
          field: "title",
          errorCode: contracts.ErrorCodes.MinLength,
          params: { min: 3 },
        },
      ],
    }),
  ).toEqual({
    errorCode: contracts.ErrorCodes.ValidationFailed,
    fieldErrors: [
      { field: "email", errorCode: contracts.ErrorCodes.InvalidEmail },
      {
        field: "title",
        errorCode: contracts.ErrorCodes.MinLength,
        params: { min: 3 },
      },
    ],
  });
});

it("normalizes valid Problem Details without field errors", () => {
  const response = new Response(null, { status: 422 });

  expect(
    normalizeApiProblem(response, {
      type: VALIDATION_PROBLEM_TYPE,
      title: VALIDATION_PROBLEM_TITLE,
      status: response.status,
      errorCode: contracts.ErrorCodes.ValidationFailed,
    }),
  ).toEqual({
    errorCode: contracts.ErrorCodes.ValidationFailed,
    fieldErrors: [],
  });
});

it("rejects field parameters with the wrong count or scalar type", () => {
  const response = new Response(null, { status: 422 });

  for (const params of [{}, { min: "three" }]) {
    expect(
      normalizeApiProblem(response, {
        type: VALIDATION_PROBLEM_TYPE,
        title: VALIDATION_PROBLEM_TITLE,
        status: response.status,
        errorCode: contracts.ErrorCodes.ValidationFailed,
        errors: [
          { field: "title", errorCode: contracts.ErrorCodes.MinLength, params },
        ],
      }),
    ).toEqual({
      errorCode: frontendErrorCodes.unknownError,
      fieldErrors: [],
    });
  }
});

it("accepts a string parameter when its catalog definition requires one", async () => {
  vi.resetModules();
  vi.doMock(CONTRACTS_MODULE_ID, () => ({
    ...contracts,
    errorCodeCatalog: {
      ...contracts.errorCodeCatalog,
      [contracts.ErrorCodes.MinLength]: {
        ...contracts.errorCodeCatalog[contracts.ErrorCodes.MinLength],
        params: { min: "string" },
      },
    },
  }));

  try {
    const { normalizeApiProblem: normalizeWithStringParameter } =
      await import("@/shared/http/api-response.js");
    const response = new Response(null, { status: 422 });

    expect(
      normalizeWithStringParameter(response, {
        type: VALIDATION_PROBLEM_TYPE,
        title: VALIDATION_PROBLEM_TITLE,
        status: response.status,
        errorCode: contracts.ErrorCodes.ValidationFailed,
        errors: [
          {
            field: "title",
            errorCode: contracts.ErrorCodes.MinLength,
            params: { min: "three" },
          },
        ],
      }),
    ).toEqual({
      errorCode: contracts.ErrorCodes.ValidationFailed,
      fieldErrors: [
        {
          field: "title",
          errorCode: contracts.ErrorCodes.MinLength,
          params: { min: "three" },
        },
      ],
    });
  } finally {
    vi.doUnmock(CONTRACTS_MODULE_ID);
    vi.resetModules();
  }
});

it("rejects Problem Details whose HTTP and catalog statuses disagree", () => {
  const response = new Response(null, { status: 409 });
  const errorCode = contracts.ErrorCodes.WorkspaceAccessDenied;

  expect(contracts.errorCodeCatalog[errorCode].httpStatus).not.toBe(
    response.status,
  );
  expect(
    normalizeApiProblem(response, {
      type: WORKSPACE_PROBLEM_TYPE,
      title: WORKSPACE_PROBLEM_TITLE,
      status: 409,
      errorCode,
    }),
  ).toEqual({
    errorCode: frontendErrorCodes.invalidApiResponse,
    fieldErrors: [],
  });
});

it("preserves a trace ID and normalizes unknown Problem Details codes", () => {
  const traceId = "trace-unknown-error";
  const response = new Response(null, { status: 400 });

  expect(
    normalizeApiProblem(response, {
      type: "urn:nexsignvault:problem:unknown",
      title: "Unknown problem",
      status: 400,
      errorCode: "NEWER_CLIENT_CODE",
      traceId,
    }),
  ).toEqual({
    errorCode: frontendErrorCodes.unknownError,
    fieldErrors: [],
    traceId,
  });
});

it("rejects unknown field codes instead of leaking unvalidated field details", () => {
  const errorCode = contracts.ErrorCodes.WorkspaceAccessDenied;
  const response = new Response(null, {
    status: contracts.errorCodeCatalog[errorCode].httpStatus,
  });

  expect(
    normalizeApiProblem(response, {
      type: WORKSPACE_PROBLEM_TYPE,
      title: WORKSPACE_PROBLEM_TITLE,
      status: response.status,
      errorCode,
      errors: [{ field: "workspaceId", errorCode: "NEWER_FIELD_CODE" }],
    }),
  ).toEqual({
    errorCode: frontendErrorCodes.unknownError,
    fieldErrors: [],
  });
});

it("distinguishes timeout, network, and unexpected transport failures", () => {
  const timeout = new DOMException("request timed out", "TimeoutError");
  const abort = new DOMException("request aborted", "AbortError");
  const consoleError = vi.spyOn(console, "error").mockImplementation(vi.fn());

  expect(normalizeApiTransportError(timeout)).toEqual({
    errorCode: frontendErrorCodes.requestTimeout,
    fieldErrors: [],
  });
  expect(normalizeApiTransportError(abort)).toEqual({
    errorCode: frontendErrorCodes.requestTimeout,
    fieldErrors: [],
  });
  expect(normalizeApiTransportError(new TypeError("fetch failed"))).toEqual({
    errorCode: frontendErrorCodes.networkError,
    fieldErrors: [],
  });
  expect(normalizeApiTransportError(new Error("unexpected"))).toEqual({
    errorCode: frontendErrorCodes.unknownError,
    fieldErrors: [],
  });
  expect(consoleError).toHaveBeenCalledWith(
    UNEXPECTED_TRANSPORT_FAILURE_MESSAGE,
    { errorName: "Error" },
  );
});

it("maps non-error transport values to unknown failures without exposing them", () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(vi.fn());

  expect(normalizeApiTransportError(null)).toEqual({
    errorCode: frontendErrorCodes.unknownError,
    fieldErrors: [],
  });
  expect(consoleError).toHaveBeenCalledWith(
    UNEXPECTED_TRANSPORT_FAILURE_MESSAGE,
    { errorName: "Unknown" },
  );
});
