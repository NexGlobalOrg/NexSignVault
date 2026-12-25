import { useQuery, useQueryClient } from "@tanstack/react-query";

import type { SessionPort } from "@/app/contracts/session-port.js";
import { SessionRequestError } from "@/app/contracts/session-request-error.js";
import { mapSessionToViewModel } from "@/app/presentation/mappers/session-view-model.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import type { ApiErrorCode } from "@/shared/errors/client-error-codes.js";

/**
 * Query-cache namespace for workspace-scoped session context.
 *
 * @remarks
 * Workspace ID follows this namespace in the React Query key.
 *
 */
const CURRENT_SESSION_QUERY_KEY = "current-session";

/**
 * Workspace scope and application capability for loading session context.
 *
 * @remarks
 * The hook consumes an HTTP-backed port without referencing the mock layer.
 *
 */
interface CurrentSessionQueryOptions {
  /**
   * Current-session HTTP-backed application operation.
   *
   * @remarks
   * The port returns a response already validated by its adapter.
   *
   */
  readonly getCurrentSession: SessionPort["getCurrentSession"];
  /**
   * Workspace identifier for the session request and query cache.
   *
   * @remarks
   * Separate workspace scopes must not share cached session data.
   *
   */
  readonly workspaceId: string;
  /**
   * Optional preference update operation supplied by application composition.
   *
   * @remarks
   * It remains presentation-independent and HTTP-backed.
   *
   */
  readonly updatePreferences?: SessionPort["updatePreferences"];
}

/**
 * Session request state exposed to application-shell consumers.
 *
 * @remarks
 * Session identity is converted to a display model before reaching the UI.
 *
 */
interface CurrentSessionQueryResult {
  /**
   * Normalized error code for localized session feedback.
   *
   * @remarks
   * The value is absent when the query has not failed.
   *
   */
  readonly sessionErrorCode: ApiErrorCode | undefined;
  /**
   * Whether the last session request failed.
   *
   * @remarks
   * This distinguishes the retry state from initial loading.
   *
   */
  readonly isSessionError: boolean;
  /**
   * Whether the initial session request is pending.
   *
   * @remarks
   * The shell uses this to select its loading presentation.
   *
   */
  readonly isSessionPending: boolean;
  /**
   * Retries the current-session request.
   *
   * @remarks
   * The callback reuses the query's configured HTTP-backed operation.
   *
   */
  readonly retrySessionQuery: () => void;
  /**
   * Display-ready user and active workspace values.
   *
   * @remarks
   * This model excludes transport-only session claims.
   *
   */
  readonly session: ReturnType<typeof mapSessionToViewModel> | undefined;
  /**
   * Updates the persisted session language preference.
   *
   * @remarks
   * The result confirms whether the HTTP update committed.
   *
   */
  readonly updateLanguage: (language: "en" | "pt-BR") => Promise<boolean>;
}

/**
 * Loads validated session context scoped to the current workspace.
 *
 * @remarks
 * Only the application port is injected; query state contains no mock-specific
 * behavior.
 *
 * @param options - Workspace identity and HTTP-backed session capability.
 *
 * @param options.getCurrentSession - HTTP-backed current-session operation.
 *
 * @param options.workspaceId - Current workspace request scope.
 *
 * @param options.updatePreferences - Optional HTTP preference update operation.
 *
 * @returns Session data, request state, and retry behavior.
 *
 */
export function useCurrentSessionQuery({
  getCurrentSession,
  updatePreferences,
  workspaceId,
}: CurrentSessionQueryOptions): CurrentSessionQueryResult {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [CURRENT_SESSION_QUERY_KEY, workspaceId],
    queryFn: ({ signal }) => getCurrentSession(signal),
    select: mapSessionToViewModel,
  });
  const hasSessionQueryError = query.isError;
  const requestError = query.error;
  const isSessionRequestError = requestError instanceof SessionRequestError;
  let errorCode: ApiErrorCode | undefined;

  if (hasSessionQueryError) {
    if (isSessionRequestError) {
      errorCode = requestError.failure.errorCode;
    } else {
      console.error("Unexpected current-session query failure.", requestError);
      errorCode = frontendErrorCodes.unknownError;
    }
  }

  /**
   * Retries the current-session request after a recoverable failure.
   *
   * @remarks
   * The refetch preserves the query key and injected session operation.
   *
   * @returns Nothing.
   *
   */
  function retrySessionQuery(): void {
    void query.refetch();
  }

  /**
   * Updates the session language preference through the HTTP port.
   *
   * @remarks
   * Cache data is refreshed only after a validated server response.
   *
   * @param language - Supported presentation language.
   *
   * @returns Whether the preference update committed successfully.
   *
   */
  async function updateLanguage(language: "en" | "pt-BR"): Promise<boolean> {
    const hasPreferencePort = updatePreferences !== undefined;
    if (!hasPreferencePort) return false;
    try {
      const controller = new AbortController();
      const updated = await updatePreferences({ language }, controller.signal);
      queryClient.setQueryData(
        [CURRENT_SESSION_QUERY_KEY, workspaceId],
        updated,
      );
      return true;
    } catch {
      return false;
    }
  }

  return {
    sessionErrorCode: errorCode,
    isSessionError: query.isError,
    isSessionPending: query.isPending,
    retrySessionQuery,
    session: query.data,
    updateLanguage,
  };
}
