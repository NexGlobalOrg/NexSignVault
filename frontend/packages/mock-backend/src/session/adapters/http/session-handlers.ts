import { HttpResponse, http } from "msw";

import { parseJson } from "@nexsignvault/validation/json";

import type {
  createSessionController,
  SessionControllerResponse,
} from "@/session/application/session-controller.js";
import {
  createMockTransportSimulator,
  withMockTransport,
  type MockLatencyOptions,
  type MockTransportOptions,
} from "@/shared/adapters/http/mock-transport-simulation.js";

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
 * Creates the current-session route handlers.
 *
 * @remarks
 * The mock handlers follow the same URL, workspace scope, transport
 * simulation, and response contract as the production API.
 *
 * @param controller - Session operation implementation.
 *
 * @param transport - Centralized latency and failure simulation settings.
 *
 * @returns The session API handlers.
 *
 */
export function createSessionHandlers(
  controller: ReturnType<typeof createSessionController>,
  transport: MockTransportOptions | MockLatencyOptions,
) {
  const simulate = createMockTransportSimulator(transport);
  return [
    http.get(
      SESSION_ROUTE,
      withMockTransport(simulate, async ({ request }) =>
        toResponse(
          await controller.get(request.headers.get(workspaceHeaderName)),
        ),
      ),
    ),
    http.patch(
      SESSION_ROUTE,
      withMockTransport(simulate, async ({ request }) => {
        const parsed = parseJson(await request.text());
        const hasValidJson = parsed.success;
        return toResponse(
          await controller.updatePreferences(
            request.headers.get(workspaceHeaderName),
            hasValidJson ? parsed.data : undefined,
          ),
        );
      }),
    ),
  ];
}
