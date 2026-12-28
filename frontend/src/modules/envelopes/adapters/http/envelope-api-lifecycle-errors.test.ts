import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";

import { envelopeHandlers } from "@nexsignvault/mock-backend/testing";

import {
  createEnvelope,
  sendEnvelope,
} from "@/modules/envelopes/adapters/http/envelope-api.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * MSW endpoint pattern for lifecycle send requests.
 *
 * @remarks
 * The adapter resolves the concrete workspace URL at request time.
 *
 */
const LIFECYCLE_SEND_ROUTE = "*/api/v1/envelopes/:envelopeId/send";
/**
 * Standard JSON media type used by response fixtures.
 *
 * @remarks
 * Lifecycle success handling requires this exact media type.
 *
 */
const JSON_MEDIA_TYPE = "application/json";
/**
 * Unexpected media type used to verify lifecycle validation.
 *
 * @remarks
 * Successful-looking JSON with this type must be rejected.
 *
 */
const TEXT_MEDIA_TYPE = "text/plain";
/**
 * HTTP status used by malformed lifecycle response fixtures.
 *
 * @remarks
 * Status alone does not prove a valid lifecycle payload.
 *
 */
const OK_STATUS = 200;
/**
 * Valid envelope title shared by create requests.
 *
 * @remarks
 * It satisfies the client request schema's title constraints.
 *
 */
const VALID_TITLE = "Services agreement";
/**
 * Valid recipient email shared by create requests.
 *
 * @remarks
 * It allows tests to focus on response behavior.
 *
 */
const VALID_EMAIL = "person@example.com";
/**
 * Valid persisted envelope used as a schema baseline.
 *
 * @remarks
 * The shape matches the canonical list-item contract.
 *
 */
const lifecycleEnvelope = {
  createdAt: "2026-12-26T12:00:00.000Z",
  id: "NX-2025-901",
  recipientEmail: VALID_EMAIL,
  status: "awaiting_signature",
  title: VALID_TITLE,
  updatedAt: "2026-12-26T12:01:00.000Z",
};
/**
 * Mock Service Worker server configured with the envelope API handlers.
 *
 * @remarks
 * Tests replace individual handlers for malformed lifecycle responses.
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

/**
 * Returns malformed JSON for a lifecycle response.
 *
 * @remarks
 * The fixture verifies parse-error normalization after a nominally successful status.
 *
 * @returns An HTTP 200 response whose body is malformed JSON.
 *
 */
function malformedLifecycleResponse() {
  return new HttpResponse("{", {
    headers: { ["Content-Type"]: JSON_MEDIA_TYPE },
    status: OK_STATUS,
  });
}

/**
 * Returns a valid-looking envelope body without the JSON media type.
 *
 * @remarks
 * The adapter must require the documented lifecycle response media type.
 *
 * @returns An HTTP 200 text response with a valid envelope body.
 *
 */
function wrongMediaLifecycleResponse() {
  return new HttpResponse(JSON.stringify(lifecycleEnvelope), {
    headers: { ["Content-Type"]: TEXT_MEDIA_TYPE },
    status: OK_STATUS,
  });
}

/**
 * Returns a successful-status body that violates the envelope schema.
 *
 * @remarks
 * The malformed body verifies runtime response validation.
 *
 * @returns A JSON response with HTTP 200 and incomplete envelope data.
 *
 */
function invalidEnvelopeLifecycleResponse() {
  return HttpResponse.json({ id: "invalid" }, { status: OK_STATUS });
}

/**
 * Creates one draft envelope through the mock API.
 *
 * @remarks
 * Lifecycle rejection tests need a real persisted envelope identifier.
 *
 * @returns The created envelope identifier.
 *
 */
async function createDraftEnvelopeId(): Promise<string> {
  const created = await createEnvelope({
    title: VALID_TITLE,
    recipientEmail: VALID_EMAIL,
  });
  const isCreated = created.success;
  expect(isCreated).toBe(true);
  if (!isCreated) {
    throw new Error("The create-envelope request failed unexpectedly.");
  }
  return created.data.id;
}

it("normalizes malformed lifecycle JSON as an invalid response", async () => {
  const envelopeId = await createDraftEnvelopeId();
  server.use(http.post(LIFECYCLE_SEND_ROUTE, malformedLifecycleResponse));

  const result = await sendEnvelope({ envelopeId });

  expect(result).toMatchObject({
    success: false,
    error: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
});

it("rejects lifecycle responses with an unexpected media type", async () => {
  const envelopeId = await createDraftEnvelopeId();
  server.use(http.post(LIFECYCLE_SEND_ROUTE, wrongMediaLifecycleResponse));

  const result = await sendEnvelope({ envelopeId });

  expect(result).toMatchObject({
    success: false,
    error: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
});

it("rejects lifecycle responses that violate the envelope schema", async () => {
  const envelopeId = await createDraftEnvelopeId();
  server.use(http.post(LIFECYCLE_SEND_ROUTE, invalidEnvelopeLifecycleResponse));

  const result = await sendEnvelope({ envelopeId });

  expect(result).toMatchObject({
    success: false,
    error: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
});

it("normalizes lifecycle transport failures", async () => {
  const envelopeId = await createDraftEnvelopeId();
  vi.spyOn(globalThis, "fetch").mockRejectedValue(
    new TypeError("sensitive lifecycle detail"),
  );

  const result = await sendEnvelope({ envelopeId });

  expect(result).toMatchObject({
    success: false,
    error: {
      errorCode: frontendErrorCodes.networkError,
      fieldErrors: [],
    },
  });
});
