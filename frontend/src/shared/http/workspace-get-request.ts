/**
 * Maximum lifetime for workspace-scoped GET requests.
 *
 * @remarks
 * A single timeout policy keeps list and global-search requests consistent.
 *
 */
const WORKSPACE_GET_TIMEOUT_MS = 15_000;

/**
 * Holds browser response metadata and the untrusted response body.
 *
 * @remarks
 * Feature adapters validate status, media type, JSON, and schemas separately.
 *
 */
export interface WorkspaceGetResponse {
  /**
   * Browser response metadata.
   *
   * @remarks
   * Feature adapters inspect status and content type before parsing the body.
   *
   */
  readonly response: Response;

  /**
   * Untrusted response body as text.
   *
   * @remarks
   * The text is parsed and validated at its owning feature boundary.
   *
   */
  readonly responseText: string;
}

/**
 * Sends a workspace-scoped GET request with timeout and observer cancellation.
 *
 * @remarks
 * Errors propagate to the feature adapter for endpoint-specific normalization.
 *
 * @param requestUrl - Fully constructed endpoint URL and query parameters.
 *
 * @param workspaceId - Optional workspace identity sent as a request header.
 *
 * @param signal - Active observer signal for cancelling obsolete requests.
 *
 * @returns Response metadata and untrusted body text.
 *
 */
export async function sendWorkspaceGetRequest(
  requestUrl: URL,
  workspaceId: string | undefined,
  signal: AbortSignal,
): Promise<WorkspaceGetResponse> {
  const timeoutSignal = AbortSignal.timeout(WORKSPACE_GET_TIMEOUT_MS);
  const requestSignal = AbortSignal.any([signal, timeoutSignal]);
  const hasWorkspaceId = workspaceId !== undefined;
  const headers = hasWorkspaceId ? { ["X-Workspace-Id"]: workspaceId } : {};
  const response = await fetch(requestUrl, {
    headers,
    method: "GET",
    signal: requestSignal,
  });
  const responseText = await response.text();

  return { response, responseText };
}
