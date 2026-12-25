import { HttpResponse, http } from "msw";

import { parseJson } from "@nexsignvault/validation/json";

import type { MockLatencyOptions } from "@/envelopes/adapters/http/mock-request-latency.js";
import { createMockRequestLatency } from "@/envelopes/adapters/http/mock-request-latency.js";
import type {
  createSessionController,
  SessionControllerResponse,
} from "@/session/application/session-controller.js";

/**
 * Workspace header used by the current-session API contract.
 *
 * @remarks
 * Session context is resolved for the explicitly selected workspace.
 *
 */
const workspaceHeaderName = "X-Workspace-Id";
/**
 * Canonical session route shared by GET and PATCH handlers.
 *
 * @remarks
 * MSW intercepts both operations through the same workspace endpoint.
 *
 */
const SESSION_ROUTE = "*/api/v1/session";

/**
 * Converts a controller response into its canonical HTTP representation.
 *
 * @remarks
 * The controller's content type and status are preserved in the mock response.
 *
 * @param result - Validated session controller response.
 *
 * @returns The matching JSON or Problem Details response.
 *
 */
function toResponse(result: SessionControllerResponse) {
  return HttpResponse.json(result.body, {
    status: result.status,
    headers: new Headers([["Content-Type", result.contentType]]),
  });
}

/**
 * Creates the current-session route handler.
 *
 * @remarks
 * The mock handler follows the same URL, workspace scope, latency, and
 * response contract as the production API.
 *
 * @param controller - Session operation implementation.
 *
 * @param latency - Mock-only response latency configuration.
 *
 * @returns The session API handler.
 *
 */
export function createSessionHandlers(
  controller: ReturnType<typeof createSessionController>,
  latency: MockLatencyOptions,
) {
  const wait = createMockRequestLatency(latency);

  return [
    http.get(SESSION_ROUTE, async ({ request }) => {
      await wait(request);
      return toResponse(
        await controller.get(request.headers.get(workspaceHeaderName)),
      );
    }),
    http.patch(SESSION_ROUTE, async ({ request }) => {
      await wait(request);
      const parsed = parseJson(await request.text());
      const hasValidJson = parsed.success;
      return toResponse(
        await controller.updatePreferences(
          request.headers.get(workspaceHeaderName),
          hasValidJson ? parsed.data : undefined,
        ),
      );
    }),
  ];
}
