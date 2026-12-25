import { HttpResponse, http } from "msw";

import { parseJson } from "@nexsignvault/validation/json";

import type {
  ContactControllerResponse,
  createContactController,
} from "@/contacts/application/contact-controller.js";
import {
  createMockRequestLatency,
  type MockLatencyOptions,
} from "@/envelopes/adapters/http/mock-request-latency.js";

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
 * Contract value used when a contact status filter is omitted.
 *
 * @remarks
 * The value preserves the production collection endpoint's unfiltered query.
 *
 */
const defaultStatusFilter = "all";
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
 * @param wait - Validated mock-only request latency handler.
 *
 * @returns Collection list and creation handlers.
 *
 */
function createCollectionHandlers(
  controller: ReturnType<typeof createContactController>,
  wait: ReturnType<typeof createMockRequestLatency>,
) {
  return [
    http.get(contactCollectionRoute, async ({ request }) => {
      await wait(request);
      const url = new URL(request.url);
      return toResponse(
        await controller.list(
          request.headers.get(workspaceHeaderName),
          url.searchParams.get("search") ?? "",
          url.searchParams.get("status") ?? defaultStatusFilter,
        ),
      );
    }),
    http.post(contactCollectionRoute, async ({ request }) => {
      await wait(request);
      const parsed = parseJson(await request.text());
      const isRequestBodyValid = parsed.success;
      return toResponse(
        await controller.create(
          request.headers.get(workspaceHeaderName),
          isRequestBodyValid ? parsed.data : undefined,
        ),
      );
    }),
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
 * @param wait - Validated mock-only request latency handler.
 *
 * @returns Item update and duplicate handlers.
 *
 */
function createItemHandlers(
  controller: ReturnType<typeof createContactController>,
  wait: ReturnType<typeof createMockRequestLatency>,
) {
  return [
    http.patch("*/api/v1/contacts/:contactId", async ({ request, params }) => {
      await wait(request);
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
    http.post(
      "*/api/v1/contacts/:contactId/copies",
      async ({ request, params }) => {
        await wait(request);
        const contactId = params["contactId"];
        const isContactIdString = typeof contactId === "string";
        const id = isContactIdString ? contactId : "";
        return toResponse(
          await controller.duplicate(
            request.headers.get(workspaceHeaderName),
            id,
          ),
        );
      },
    ),
  ];
}

/**
 * Registers contact collection and mutation handlers with mock latency.
 *
 * @remarks
 * The handlers preserve the application's HTTP contract and delegate all
 * validation and workspace rules to the contact controller.
 *
 * @param controller - Workspace-scoped contact operations.
 *
 * @param latency - Validated mock-only request latency settings.
 *
 * @returns MSW handlers for contact collection and item routes.
 *
 */
export function createContactHandlers(
  controller: ReturnType<typeof createContactController>,
  latency: MockLatencyOptions,
) {
  const wait = createMockRequestLatency(latency);
  return [
    ...createCollectionHandlers(controller, wait),
    ...createItemHandlers(controller, wait),
  ];
}
