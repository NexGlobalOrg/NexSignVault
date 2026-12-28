import { ErrorCodes } from "@nexsignvault/contracts";
import {
  currentSessionResponseSchema,
  problemDetailsSchema,
  sessionPreferencesUpdateSchema,
} from "@nexsignvault/validation";

import type { SessionPreferenceStore } from "@/session/application/session-preference-store.js";
import { getDemoCurrentSession } from "@/session/data/current-session-fixtures.js";

/**
 * HTTP status for a successful controller response.
 *
 * @remarks
 * Successful session requests return validated JSON.
 *
 */
const HTTP_OK_STATUS = 200;
/**
 * HTTP status for a workspace authorization failure.
 *
 * @remarks
 * Denied scope is returned as Problem Details.
 *
 */
const HTTP_FORBIDDEN_STATUS = 403;
/**
 * HTTP status for an invalid preference update payload.
 *
 * @remarks
 * Language values must belong to the supported session locale enum.
 *
 */
const HTTP_UNPROCESSABLE_STATUS = 422;
/**
 * HTTP status used when preference persistence fails.
 *
 * @remarks Failed storage must never be reported as a successful update.
 *
 */
const HTTP_INTERNAL_ERROR_STATUS = 500;
/**
 * Localized-independent title returned for denied workspace scopes.
 *
 * @remarks
 * HTTP clients use the stable errorCode rather than this text.
 *
 */
const WORKSPACE_DENIED_TITLE = "Workspace access denied";
/**
 * Title returned for unsupported session preference payloads.
 *
 * @remarks
 * It accompanies a stable validation error code.
 *
 */
const INVALID_PREFERENCE_TITLE = "Invalid preference";
/**
 * Standard Problem Details type used without a specific problem URI.
 *
 * @remarks
 * It is shared by workspace authorization and validation failures.
 *
 */
const PROBLEM_TYPE = "about:blank";
/**
 * JSON media type for successful session responses.
 *
 * @remarks
 * It mirrors the session HTTP handler response contract.
 *
 */
const JSON_MEDIA_TYPE = "application/json";
/**
 * Problem Details media type for session authorization failures.
 *
 * @remarks
 * It mirrors the canonical problem response contract.
 *
 */
const PROBLEM_MEDIA_TYPE = "application/problem+json";

/**
 * Creates a forbidden workspace response for session operations.
 *
 * @remarks
 * It keeps workspace authorization failure shape consistent.
 *
 * @returns Stable Problem Details session response.
 *
 */
function createWorkspaceDeniedResponse(): SessionControllerResponse {
  return {
    body: problemDetailsSchema.parse({
      type: PROBLEM_TYPE,
      title: WORKSPACE_DENIED_TITLE,
      status: HTTP_FORBIDDEN_STATUS,
      errorCode: ErrorCodes.WorkspaceAccessDenied,
    }),
    contentType: PROBLEM_MEDIA_TYPE,
    status: HTTP_FORBIDDEN_STATUS,
  };
}

/**
 * Creates a validation response for unsupported session preferences.
 *
 * @remarks
 * Language updates accept only values in the shared Zod enum.
 *
 * @returns Stable validation Problem Details response.
 *
 */
function createInvalidPreferenceResponse(): SessionControllerResponse {
  return {
    body: problemDetailsSchema.parse({
      type: PROBLEM_TYPE,
      title: INVALID_PREFERENCE_TITLE,
      status: HTTP_UNPROCESSABLE_STATUS,
      errorCode: ErrorCodes.ValidationFailed,
    }),
    contentType: PROBLEM_MEDIA_TYPE,
    status: HTTP_UNPROCESSABLE_STATUS,
  };
}

/**
 * Reports an unavailable session preference store without exposing details.
 *
 * @remarks Storage failures are presented as stable Problem Details.
 *
 * @returns Stable internal-error Problem Details response.
 *
 */
function createPersistenceFailureResponse(): SessionControllerResponse {
  return {
    body: problemDetailsSchema.parse({
      type: PROBLEM_TYPE,
      title: "Unable to access session preferences",
      status: HTTP_INTERNAL_ERROR_STATUS,
      errorCode: ErrorCodes.InternalServerError,
    }),
    contentType: PROBLEM_MEDIA_TYPE,
    status: HTTP_INTERNAL_ERROR_STATUS,
  };
}

/**
 * HTTP response returned by the mock current-session controller.
 *
 * @remarks
 * The response mirrors the production success and Problem Details contract.
 *
 */
export interface SessionControllerResponse {
  /**
   * Validated response payload returned by the mock API.
   *
   * @remarks
   * Success and Problem Details bodies both cross the HTTP boundary here.
   *
   */
  readonly body: Record<string, unknown>;
  /**
   * Media type matching the response payload shape.
   *
   * @remarks
   * The handler preserves this value when it creates the HTTP response.
   *
   */
  readonly contentType: typeof JSON_MEDIA_TYPE | typeof PROBLEM_MEDIA_TYPE;
  /**
   * HTTP status matching the controller outcome.
   *
   * @remarks
   * Only successful session reads and workspace authorization failures occur.
   *
   */
  readonly status:
    | typeof HTTP_OK_STATUS
    | typeof HTTP_FORBIDDEN_STATUS
    | typeof HTTP_UNPROCESSABLE_STATUS
    | typeof HTTP_INTERNAL_ERROR_STATUS;
}

/**
 * Creates the read-only current-session operation for the mock API.
 *
 * @remarks
 * Workspace authorization is checked before the session payload is returned.
 *
 * @param store - User-scoped preference persistence.
 *
 * @returns A controller exposing session reads and preference updates.
 *
 */
export function createSessionController(store: SessionPreferenceStore) {
  return {
    /**
     * Resolves the session for one workspace scope.
     *
     * @remarks
     * Unknown and absent scopes receive the same authorization response.
     *
     * @param workspaceId - Workspace id from the request header.
     *
     * @returns A validated session or Problem Details response.
     *
     */
    async get(workspaceId: string | null): Promise<SessionControllerResponse> {
      const hasWorkspaceScope = workspaceId !== null;
      if (!hasWorkspaceScope) return createWorkspaceDeniedResponse();
      const session = getDemoCurrentSession(workspaceId);
      const hasSession = session !== undefined;
      if (!hasSession) return createWorkspaceDeniedResponse();
      try {
        const savedPreferences = await store.read(session.user.id);
        const preferences = {
          ...session.preferences,
          ...savedPreferences,
        };
        const updated = { ...session, preferences };
        return {
          body: currentSessionResponseSchema.parse(updated),
          contentType: JSON_MEDIA_TYPE,
          status: HTTP_OK_STATUS,
        };
      } catch {
        return createPersistenceFailureResponse();
      }
    },
    async updatePreferences(
      workspaceId: string | null,
      body: unknown,
    ): Promise<SessionControllerResponse> {
      const hasWorkspaceScope = workspaceId !== null;
      if (!hasWorkspaceScope) return createWorkspaceDeniedResponse();
      const session = getDemoCurrentSession(workspaceId);
      const hasSession = session !== undefined;
      if (!hasSession) return createWorkspaceDeniedResponse();
      const parsed = sessionPreferencesUpdateSchema.safeParse(body);
      const isInvalidPreference = !parsed.success;
      if (isInvalidPreference) return createInvalidPreferenceResponse();
      try {
        await store.write(session.user.id, parsed.data);
        return await this.get(workspaceId);
      } catch {
        return createPersistenceFailureResponse();
      }
    },
  };
}
