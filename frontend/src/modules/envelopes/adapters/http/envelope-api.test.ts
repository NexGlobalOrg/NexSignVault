import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";
import { envelopeHandlers } from "@nexsignvault/mock-backend/testing";
import { parseJson } from "@nexsignvault/validation/json";

import {
  cancelEnvelope,
  createEnvelope,
  sendEnvelope,
} from "@/modules/envelopes/adapters/http/envelope-api.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * MSW endpoint exercised by the envelope HTTP adapter tests.
 *
 * @remarks
 * It matches the URL resolved by the web application's development config.
 *
 */
const ENVELOPE_ENDPOINT = "http://localhost:5173/api/envelopes";
/**
 * Standard JSON media type used by successful and malformed test responses.
 *
 * @remarks
 * Adapter success handling requires this exact response media type.
 *
 */
const JSON_CONTENT_TYPE = "application/json";
/**
 * Problem Details media type used by server failure fixtures.
 *
 * @remarks
 * Failure responses are normalized only when they use this media type.
 *
 */
const PROBLEM_CONTENT_TYPE = "application/problem+json";
/**
 * HTTP status used for validation-failure Problem Details fixtures.
 *
 * @remarks
 * It represents the endpoint's documented validation response.
 *
 */
const VALIDATION_STATUS = 422;
/**
 * HTTP status used to produce a mismatched Problem Details fixture.
 *
 * @remarks
 * The body reports a different status to verify adapter rejection.
 *
 */
const BAD_REQUEST_STATUS = 400;
/**
 * Problem type identifier used by validation failure fixtures.
 *
 * @remarks
 * The adapter validates the status and error code rather than this identifier.
 *
 */
const VALIDATION_PROBLEM_TYPE = "urn:nexsignvault:problem:validation-failed";
/**
 * Problem title used by validation failure fixtures.
 *
 * @remarks
 * It provides a representative human-readable server title.
 *
 */
const VALIDATION_PROBLEM_TITLE = "Validation failed";
/**
 * Valid envelope title shared by create requests in adapter tests.
 *
 * @remarks
 * It satisfies the client request schema's title constraints.
 *
 */
const VALID_TITLE = "Services agreement";
/**
 * Valid recipient email shared by create requests in adapter tests.
 *
 * @remarks
 * It allows tests to focus on response behavior rather than request validation.
 *
 */
const VALID_EMAIL = "person@example.com";
/**
 * Mock Service Worker server configured with the envelope API handlers.
 *
 * @remarks
 * Tests replace individual handlers for malformed and failure responses.
 *
 */
const server = setupServer(...envelopeHandlers);

beforeAll(() => {
  server.listen();
});

afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});

afterAll(() => {
  server.close();
});

describe("createEnvelope HTTP adapter successful responses", () => {
  it("validates the mock API response before returning it", async () => {
    const result = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });

    expect(result.success).toBe(true);
    const isSuccessfulResponse = result.success;
    if (isSuccessfulResponse) {
      expect(result.data).toMatchObject({
        title: VALID_TITLE,
        recipientEmail: VALID_EMAIL,
        status: "draft",
      });
    }
  });

  it("returns Problem Details for invalid incoming requests", async () => {
    const response = await fetch(ENVELOPE_ENDPOINT, {
      body: JSON.stringify({ title: " ", recipientEmail: "invalid" }),
      headers: { ["Content-Type"]: JSON_CONTENT_TYPE },
      method: "POST",
    });
    const jsonResult = parseJson(await response.text());

    expect(response.status).toBe(VALIDATION_STATUS);
    expect(response.headers.get("content-type")).toContain(
      PROBLEM_CONTENT_TYPE,
    );
    expect(jsonResult.success).toBe(true);
    const isJsonResponseValid = jsonResult.success;
    if (isJsonResponseValid) {
      expect(jsonResult.data).toBeDefined();
    }
  });
});

/**
 * Returns a successful-status response that violates the envelope schema.
 *
 * @remarks
 * The malformed body verifies runtime response validation in the adapter.
 *
 * @returns A JSON response with HTTP 201 and incomplete envelope data.
 *
 */
function invalidSuccessfulResponseHandler() {
  return HttpResponse.json({ id: "invalid-response" }, { status: 201 });
}

/**
 * Returns syntactically invalid JSON under the expected response media type.
 *
 * @remarks
 * It exercises parse-error normalization after a nominally successful status.
 *
 * @returns An HTTP 201 response whose body is malformed JSON.
 *
 */
function malformedJsonHandler() {
  return new HttpResponse("{", {
    headers: { ["Content-Type"]: JSON_CONTENT_TYPE },
    status: 201,
  });
}

/**
 * Returns Problem Details whose body status differs from the HTTP status.
 *
 * @remarks
 * The fixture uses a validation code and a conflicting 400 response status.
 *
 * @returns An `application/problem+json` response with mismatched status data.
 *
 */
function mismatchedStatusHandler() {
  return HttpResponse.json(
    {
      type: VALIDATION_PROBLEM_TYPE,
      title: VALIDATION_PROBLEM_TITLE,
      status: VALIDATION_STATUS,
      errorCode: ErrorCodes.ValidationFailed,
    },
    {
      status: BAD_REQUEST_STATUS,
      headers: { ["Content-Type"]: PROBLEM_CONTENT_TYPE },
    },
  );
}

/**
 * Returns a valid-looking problem body without its required media type.
 *
 * @remarks
 * The adapter must reject error bodies that are not marked as Problem Details.
 *
 * @returns An HTTP 422 JSON response with the default application JSON type.
 *
 */
function missingProblemMediaHandler() {
  return HttpResponse.json(
    {
      type: VALIDATION_PROBLEM_TYPE,
      title: VALIDATION_PROBLEM_TITLE,
      status: VALIDATION_STATUS,
      errorCode: ErrorCodes.ValidationFailed,
    },
    { status: VALIDATION_STATUS },
  );
}

/**
 * Returns Problem Details containing an unknown server error code.
 *
 * @remarks
 * It verifies that unrecognized server codes become a safe client code.
 *
 * @returns An HTTP 500 Problem Details response with trace metadata.
 *
 */
function unknownServerCodeHandler() {
  return HttpResponse.json(
    {
      type: "urn:nexsignvault:problem:unknown",
      title: "Unknown server error",
      status: 500,
      errorCode: "UNRECOGNIZED_SERVER_CODE",
      traceId: "trace-123",
    },
    {
      status: 500,
      headers: { ["Content-Type"]: PROBLEM_CONTENT_TYPE },
    },
  );
}

describe("createEnvelope HTTP adapter malformed responses", () => {
  it("maps malformed JSON responses into validation failures", async () => {
    server.use(http.post(ENVELOPE_ENDPOINT, malformedJsonHandler));
    const result = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });

    expect(result).toMatchObject({
      success: false,
      error: {
        errorCode: frontendErrorCodes.invalidApiResponse,
        fieldErrors: [],
      },
    });
  });
});

describe("createEnvelope HTTP adapter contract failures", () => {
  it("reports invalid successful responses as contract failures", async () => {
    server.use(http.post(ENVELOPE_ENDPOINT, invalidSuccessfulResponseHandler));
    const result = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });

    expect(result).toMatchObject({
      success: false,
      error: {
        errorCode: frontendErrorCodes.invalidApiResponse,
        fieldErrors: [],
      },
    });
  });
});

describe("createEnvelope HTTP adapter Problem Details", () => {
  it("rejects Problem Details with a mismatched HTTP status", async () => {
    server.use(http.post(ENVELOPE_ENDPOINT, mismatchedStatusHandler));
    const result = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });

    expect(result).toMatchObject({
      success: false,
      error: { errorCode: frontendErrorCodes.invalidApiResponse },
    });
  });

  it("rejects error bodies without the Problem Details media type", async () => {
    server.use(http.post(ENVELOPE_ENDPOINT, missingProblemMediaHandler));
    const result = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });

    expect(result).toMatchObject({
      success: false,
      error: { errorCode: frontendErrorCodes.invalidApiResponse },
    });
  });
});

describe("createEnvelope HTTP adapter unknown server code", () => {
  it("maps unknown server error codes to a safe client code", async () => {
    server.use(http.post(ENVELOPE_ENDPOINT, unknownServerCodeHandler));
    const result = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });

    expect(result).toMatchObject({
      success: false,
      error: {
        errorCode: frontendErrorCodes.unknownError,
        fieldErrors: [],
        traceId: "trace-123",
      },
    });
  });
});

describe("envelope lifecycle HTTP adapter", () => {
  it("sends and cancels a persisted draft", async () => {
    const created = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });
    expect(created.success).toBe(true);
    const didCreationFail = !created.success;
    if (didCreationFail) return;

    const sent = await sendEnvelope({ envelopeId: created.data.id });
    expect(sent).toMatchObject({
      success: true,
      data: { id: created.data.id, status: "awaiting_signature" },
    });

    const cancelled = await cancelEnvelope({ envelopeId: created.data.id });
    expect(cancelled).toMatchObject({
      success: true,
      data: { id: created.data.id, status: "cancelled" },
    });
  });

  it("returns not found for an unknown lifecycle identifier", async () => {
    const result = await cancelEnvelope({ envelopeId: "NX-2025-999" });
    expect(result).toMatchObject({
      success: false,
      error: { errorCode: ErrorCodes.EnvelopeNotFound },
    });
  });
});

describe("createEnvelope HTTP adapter transport failures", () => {
  it("normalizes network failures without exposing transport messages", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new TypeError("sensitive transport detail"),
    );
    const result = await createEnvelope({
      title: VALID_TITLE,
      recipientEmail: VALID_EMAIL,
    });

    expect(result).toMatchObject({
      success: false,
      error: {
        errorCode: frontendErrorCodes.networkError,
        fieldErrors: [],
      },
    });
  });
});
