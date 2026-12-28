import {
  currentSessionResponseSchema,
  sessionPreferencesUpdateSchema,
} from "@nexsignvault/validation/session";

import type {
  SessionPort,
  SessionPreferencesUpdate,
} from "@/app/contracts/session-port.js";
import { SessionRequestError } from "@/app/contracts/session-request-error.js";
import { getAppConfig } from "@/config/app-config.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import { createWorkspaceJsonTransport } from "@/shared/http/workspace-json-transport.js";

/**
 * HTTP status used for successful session responses.
 *
 * @remarks
 * Any other status is normalized as an invalid session response.
 *
 */
/**
 * HTTP status accepted for validated session reads and updates.
 *
 * @remarks
 * Other statuses must be normalized through the shared transport.
 *
 */
const HTTP_OK_STATUS = 200;
/**
 * Canonical session endpoint used by GET and PATCH operations.
 *
 * @remarks
 * Both operations share workspace scope and response validation.
 *
 */
const SESSION_URL = "/api/v1/session";

/**
 * Maximum time allowed for current-session restoration.
 *
 * @remarks A stalled request must eventually expose the retry experience.
 *
 */
const SESSION_TIMEOUT_MS = 30_000;

/**
 * Workspace-aware transport for current-session requests.
 *
 * @remarks
 * Session context is validated at this HTTP boundary before UI use.
 *
 */
const { invalid, request, readJson } = createWorkspaceJsonTransport(
  () => getAppConfig().workspaceId,
  (failure) => new SessionRequestError(failure),
);

/**
 * Parses a session response and verifies any configured workspace scope.
 *
 * @remarks
 * GET and PATCH share the same status, schema and workspace invariants.
 *
 * @param response - HTTP response returned by the session endpoint.
 *
 * @param signal - Caller cancellation signal.
 *
 * @returns Validated current-session data.
 *
 * @throws {SessionRequestError} If status, schema or workspace scope is invalid.
 *
 */
async function parseSessionResponse(response: Response, signal: AbortSignal) {
  const parsed = currentSessionResponseSchema.safeParse(
    await readJson(response, signal),
  );
  const hasSuccessfulStatus = response.status === HTTP_OK_STATUS;
  const hasParsedSession = parsed.success;
  const requestedWorkspaceId = getAppConfig().workspaceId;
  const isActiveWorkspaceCorrect =
    hasParsedSession &&
    (requestedWorkspaceId === undefined ||
      parsed.data.activeWorkspace.id === requestedWorkspaceId);
  const isResponseValid = hasSuccessfulStatus && isActiveWorkspaceCorrect;
  const isInvalidResponse = !isResponseValid;
  if (isInvalidResponse) {
    throw invalid();
  }
  return parsed.data;
}

/**
 * HTTP adapter for the authenticated current-session endpoint.
 *
 * @remarks
 * The API determines identity and workspace access; the frontend supplies
 * only the selected workspace scope.
 *
 */
export const sessionApi: SessionPort = {
  async getCurrentSession(signal) {
    const deadline = AbortSignal.timeout(SESSION_TIMEOUT_MS);
    const requestSignal = AbortSignal.any([signal, deadline]);
    try {
      const response = await request(SESSION_URL, requestSignal, {
        method: "GET",
      });
      return await parseSessionResponse(response, requestSignal);
    } catch (error) {
      const didTimeOut = deadline.aborted && !signal.aborted;
      if (didTimeOut) {
        throw new SessionRequestError({
          errorCode: frontendErrorCodes.requestTimeout,
          fieldErrors: [],
        });
      }
      throw error;
    }
  },
  async updatePreferences(preferences: SessionPreferencesUpdate, signal) {
    const parsedPreferences =
      sessionPreferencesUpdateSchema.safeParse(preferences);
    const isInvalidPreference = !parsedPreferences.success;
    if (isInvalidPreference) {
      throw invalid();
    }
    const response = await request(SESSION_URL, signal, {
      method: "PATCH",
      headers: { ["Content-Type"]: "application/json" },
      body: JSON.stringify(parsedPreferences.data),
    });
    return parseSessionResponse(response, signal);
  },
};
