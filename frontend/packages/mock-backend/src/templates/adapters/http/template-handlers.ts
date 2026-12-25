import { HttpResponse, http } from "msw";

import { parseJson } from "@nexsignvault/validation/json";

import {
  createMockRequestLatency,
  type MockLatencyOptions,
} from "@/envelopes/adapters/http/mock-request-latency.js";
import type {
  TemplateControllerResponse,
  createTemplateController,
} from "@/templates/application/template-controller.js";

/**
 * HTTP header used to isolate template requests by workspace.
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
 * Contract value used when a template status filter is omitted.
 *
 * @remarks
 * The value preserves the production collection endpoint's unfiltered query.
 *
 */
const defaultStatusFilter = "all";
/**
 * Route matching the workspace template collection endpoint.
 *
 * @remarks
 * List and create operations share this collection route.
 *
 */
const templateCollectionRoute = "*/api/v1/templates";

/**
 * Converts a controller result into an HTTP response.
 *
 * @remarks
 * Keeping status and media type from the controller preserves contract-level
 * behavior across the mock transport.
 *
 * @param result - Validated controller response.
 *
 * @returns The matching MSW HTTP response.
 *
 */
function toResponse(result: TemplateControllerResponse) {
  return HttpResponse.json(result.body, {
    status: result.status,
    headers: { [contentTypeHeaderName]: result.contentType },
  });
}

/**
 * Builds template collection handlers.
 *
 * @remarks
 * Search and status filters are forwarded through the same HTTP query shape
 * used by the production adapter.
 *
 * @param controller - Workspace-scoped template operations.
 *
 * @param wait - Validated mock-only request latency handler.
 *
 * @returns Collection list and creation handlers.
 *
 */
function createCollectionHandlers(
  controller: ReturnType<typeof createTemplateController>,
  wait: ReturnType<typeof createMockRequestLatency>,
) {
  return [
    http.get(templateCollectionRoute, async ({ request }) => {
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
    http.post(templateCollectionRoute, async ({ request }) => {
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
 * Builds template item mutation handlers.
 *
 * @remarks
 * Malformed request bodies are delegated as invalid input so the controller
 * returns the same contract error as a production service.
 *
 * @param controller - Workspace-scoped template operations.
 *
 * @param wait - Validated mock-only request latency handler.
 *
 * @returns Item update and duplicate handlers.
 *
 */
function createItemHandlers(
  controller: ReturnType<typeof createTemplateController>,
  wait: ReturnType<typeof createMockRequestLatency>,
) {
  return [
    http.patch(
      "*/api/v1/templates/:templateId",
      async ({ request, params }) => {
        await wait(request);
        const templateId = params["templateId"];
        const isTemplateIdString = typeof templateId === "string";
        const id = isTemplateIdString ? templateId : "";
        const parsed = parseJson(await request.text());
        const isRequestBodyValid = parsed.success;
        return toResponse(
          await controller.update(
            request.headers.get(workspaceHeaderName),
            id,
            isRequestBodyValid ? parsed.data : undefined,
          ),
        );
      },
    ),
    http.post(
      "*/api/v1/templates/:templateId/copies",
      async ({ request, params }) => {
        await wait(request);
        const templateId = params["templateId"];
        const isTemplateIdString = typeof templateId === "string";
        const id = isTemplateIdString ? templateId : "";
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
 * Registers template collection and mutation handlers with mock latency.
 *
 * @remarks
 * The handlers preserve the application's HTTP contract and delegate all
 * validation and workspace rules to the template controller.
 *
 * @param controller - Workspace-scoped template operations.
 *
 * @param latency - Validated mock-only request latency settings.
 *
 * @returns MSW handlers for template collection and item routes.
 *
 */
export function createTemplateHandlers(
  controller: ReturnType<typeof createTemplateController>,
  latency: MockLatencyOptions,
) {
  const wait = createMockRequestLatency(latency);
  return [
    ...createCollectionHandlers(controller, wait),
    ...createItemHandlers(controller, wait),
  ];
}
