import { HttpResponse, http } from "msw";

import { parseJson } from "@nexsignvault/validation/json";

import type {
  ContactControllerResponse,
  createContactController,
} from "@/contacts/application/contact-controller.js";
import {
  createMockTransportSimulator,
  withMockTransport,
  type MockLatencyOptions,
  type MockTransportOptions,
  type MockTransportSimulator,
} from "@/shared/adapters/http/mock-transport-simulation.js";

/**
 * HTTP header used to isolate contact requests by workspace.
 *
 * @remarks
 * Every route reads this shared header before invoking its controller.
 *
 */
const workspaceHeaderName = "X-Workspace-Id";
/**
 * HTTP header containing the response media type.
 *
 * @remarks
 * The response mirrors the media type returned by the controller.
 *
 */
const contentTypeHeaderName = "Content-Type";
/**
 * Route matching the workspace contact collection endpoint.
 *
 * @remarks
 * List and create operations share this collection route.
 *
 */
const contactCollectionRoute = "*/api/v1/contacts";

/**
 * Converts a controller result into an HTTP response.
 *
 * @remarks
 * The handler preserves the controller's status and content type for parity
 * with the production HTTP contract.
 *
 * @param result - Validated controller response.
 *
 * @returns The matching MSW HTTP response.
 *
 */
function toResponse(result: ContactControllerResponse) {
  return HttpResponse.json(result.body, {
    status: result.status,
    headers: { [contentTypeHeaderName]: result.contentType },
  });
}

/**
 * Builds contact collection handlers.
 *
 * @remarks
 * Search and status filters use the same query parameters expected by the
 * production adapter.
 *
 * @param controller - Workspace-scoped contact operations.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns Collection list and creation handlers.
 *
 */
function createCollectionHandlers(
  controller: ReturnType<typeof createContactController>,
  simulate: MockTransportSimulator,
) {
  return [
    http.get(
      contactCollectionRoute,
      withMockTransport(simulate, async ({ request }) => {
        const url = new URL(request.url);
        const query: Record<string, string> = Object.fromEntries(
          url.searchParams.entries(),
        );
        return toResponse(
          await controller.list(
            request.headers.get(workspaceHeaderName),
            query,
          ),
        );
      }),
    ),
    http.post(
      contactCollectionRoute,
      withMockTransport(simulate, async ({ request }) => {
        const parsed = parseJson(await request.text());
        const isRequestBodyValid = parsed.success;
        return toResponse(
          await controller.create(
            request.headers.get(workspaceHeaderName),
            isRequestBodyValid ? parsed.data : undefined,
          ),
        );
      }),
    ),
  ];
}

/**
 * Builds contact item mutation handlers.
 *
 * @remarks
 * Malformed request bodies remain invalid input and are handled by the
 * controller using the normal API error response.
 *
 * @param controller - Workspace-scoped contact operations.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns Item update and duplicate handlers.
 *
 */
function createItemHandlers(
  controller: ReturnType<typeof createContactController>,
  simulate: MockTransportSimulator,
) {
  return [
    http.patch(
      "*/api/v1/contacts/:contactId",
      withMockTransport(simulate, async ({ request, params }) => {
        const contactId = params["contactId"];
        const isContactIdString = typeof contactId === "string";
        const id = isContactIdString ? contactId : "";
        const parsed = parseJson(await request.text());
        const isRequestBodyValid = parsed.success;
        return toResponse(
          await controller.update(
            request.headers.get(workspaceHeaderName),
            id,
            isRequestBodyValid ? parsed.data : undefined,
          ),
        );
      }),
    ),
    http.post(
      "*/api/v1/contacts/:contactId/copies",
      withMockTransport(simulate, async ({ request, params }) => {
        const contactId = params["contactId"];
        const isContactIdString = typeof contactId === "string";
        const id = isContactIdString ? contactId : "";
        return toResponse(
          await controller.duplicate(
            request.headers.get(workspaceHeaderName),
            id,
          ),
        );
      }),
    ),
  ];
}

/**
 * Registers contact collection and mutation handlers with mock transport.
 *
 * @remarks
 * The handlers preserve the application's HTTP contract and delegate all
 * validation and workspace rules to the contact controller.
 *
 * @param controller - Workspace-scoped contact operations.
 *
 * @param transport - Centralized latency and failure simulation settings.
 *
 * @returns MSW handlers for contact collection and item routes.
 *
 */
export function createContactHandlers(
  controller: ReturnType<typeof createContactController>,
  transport: MockTransportOptions | MockLatencyOptions,
) {
  const simulate = createMockTransportSimulator(transport);
  return [
    ...createCollectionHandlers(controller, simulate),
    ...createItemHandlers(controller, simulate),
  ];
}
