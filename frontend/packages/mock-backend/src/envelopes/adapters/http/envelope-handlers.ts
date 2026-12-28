import { HttpResponse, http } from "msw";

import { parseJson } from "@nexsignvault/validation/json";

import type {
  EnvelopeController,
  EnvelopeControllerResponse,
} from "@/envelopes/application/controllers/envelope-controller.js";
import {
  createMockTransportSimulator,
  withMockTransport,
  type MockLatencyOptions,
  type MockTransportOptions,
  type MockTransportSimulator,
} from "@/shared/adapters/http/mock-transport-simulation.js";

/**
 * Header containing the workspace scope required by versioned routes.
 *
 * @remarks
 * The legacy create route also accepts this optional header.
 *
 */
const workspaceHeaderName = "X-Workspace-Id";
/**
 * URL path for the workspace envelope collection endpoint.
 *
 * @remarks
 * The list handler uses this canonical versioned route.
 *
 */
const envelopeCollectionRoute = "*/api/v1/envelopes";
/**
 * URL path for global envelope search.
 *
 * @remarks
 * Search results are still constrained by the workspace request header.
 *
 */
const envelopeSearchRoute = "*/api/v1/search";
/**
 * URL path for legacy envelope creation.
 *
 * @remarks
 * This route remains compatible with existing application contracts.
 *
 */
const envelopeCreateRoute = "*/api/envelopes";
/**
 * URL path for submitting an envelope for signature.
 *
 * @remarks
 * The controller validates workspace and lifecycle state.
 *
 */
const envelopeSendRoute = "*/api/v1/envelopes/:envelopeId/send";
/**
 * URL path for cancelling an in-flight envelope.
 *
 * @remarks
 * The controller validates workspace and lifecycle state.
 *
 */
const envelopeCancelRoute = "*/api/v1/envelopes/:envelopeId/cancel";

/**
 * Serializes a validated controller response through the MSW transport.
 *
 * @remarks
 * The controller owns response validation and stable status selection.
 *
 * @param result - Framework-independent response body and metadata.
 *
 * @returns An MSW response using the approved media type.
 *
 */
function toMswResponse(result: EnvelopeControllerResponse): Response {
  return HttpResponse.json(result.body, {
    status: result.status,
    headers: { ["Content-Type"]: result.contentType },
  });
}

/**
 * Builds the workspace-scoped envelope list handler.
 *
 * @remarks
 * Repeated status parameters remain arrays to preserve multi-status filters.
 *
 * @param controller - Controller implementing application-level operations.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The GET collection handler.
 *
 */
function createListHandler(
  controller: EnvelopeController,
  simulate: MockTransportSimulator,
) {
  return http.get(
    envelopeCollectionRoute,
    withMockTransport(simulate, async ({ request }) => {
      const url = new URL(request.url);
      const query: Record<string, string | string[]> = Object.fromEntries(
        url.searchParams.entries(),
      );
      const statuses = url.searchParams.getAll("status");
      const hasStatusFilters = statuses.length > 0;
      if (hasStatusFilters) query["status"] = statuses;
      else delete query["status"];
      const result = await controller.list({
        workspaceId: request.headers.get(workspaceHeaderName),
        query,
      });
      return toMswResponse(result);
    }),
  );
}

/**
 * Builds the workspace-scoped global search handler.
 *
 * @remarks
 * Query parameters are forwarded without changing their HTTP representation.
 *
 * @param controller - Controller implementing application-level operations.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The GET search handler.
 *
 */
function createSearchHandler(
  controller: EnvelopeController,
  simulate: MockTransportSimulator,
) {
  return http.get(
    envelopeSearchRoute,
    withMockTransport(simulate, async ({ request }) => {
      const url = new URL(request.url);
      const query = Object.fromEntries(url.searchParams.entries());
      const result = await controller.search({
        workspaceId: request.headers.get(workspaceHeaderName),
        query,
      });
      return toMswResponse(result);
    }),
  );
}

/**
 * Builds the compatible envelope creation handler.
 *
 * @remarks
 * Invalid JSON is distinguished from a valid JSON value for stable API errors.
 *
 * @param controller - Controller implementing application-level operations.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The POST creation handler.
 *
 */
function createCreateHandler(
  controller: EnvelopeController,
  simulate: MockTransportSimulator,
) {
  return http.post(
    envelopeCreateRoute,
    withMockTransport(simulate, async ({ request }) => {
      const jsonResult = parseJson(await request.text());
      const isJsonValid = jsonResult.success;
      const result = await controller.create({
        workspaceId: request.headers.get(workspaceHeaderName),
        body: isJsonValid ? jsonResult.data : undefined,
        isJsonValid,
      });
      return toMswResponse(result);
    }),
  );
}

/**
 * Reads a route parameter as one envelope identifier.
 *
 * @remarks
 * MSW parameters are treated as untrusted transport values before delegation.
 *
 * @param parameter - Raw parameter extracted from the request path.
 *
 * @returns A string identifier or an empty value for invalid input.
 *
 */
function getEnvelopeId(parameter: unknown): string {
  const isStringParameter = typeof parameter === "string";
  if (isStringParameter) return parameter;
  const isArrayParameter = Array.isArray(parameter);
  if (!isArrayParameter) return "";
  const firstParameter: unknown = parameter[0];
  const isFirstParameterString = typeof firstParameter === "string";
  if (!isFirstParameterString) return "";
  return firstParameter;
}

/**
 * Builds one lifecycle handler for a canonical envelope route.
 *
 * @remarks
 * Send and cancel share the same request shape while retaining separate
 * controller operations and route paths.
 *
 * @param controller - Controller implementing application-level operations.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @param action - Lifecycle operation associated with this route.
 *
 * @returns The POST lifecycle handler.
 *
 */
function createTransitionHandler(
  controller: EnvelopeController,
  simulate: MockTransportSimulator,
  action: "send" | "cancel",
) {
  const isSendAction = action === "send";
  const route = isSendAction ? envelopeSendRoute : envelopeCancelRoute;
  const transition = isSendAction ? controller.send : controller.cancel;
  return http.post(
    route,
    withMockTransport(simulate, async ({ request, params }) => {
      const envelopeId = getEnvelopeId(params["envelopeId"]);
      const result = await transition({
        workspaceId: request.headers.get(workspaceHeaderName),
        envelopeId,
      });
      return toMswResponse(result);
    }),
  );
}

/**
 * Builds MSW handlers for the canonical envelope API routes.
 *
 * @remarks
 * Handlers only extract HTTP data, delegate to the framework-independent
 * controller, and serialize validated results.
 *
 * @param controller - Controller implementing application-level operations.
 *
 * @param transport - Centralized latency and failure simulation settings.
 *
 * @returns Handlers for list, search, create, send, and cancel routes.
 *
 */
export function createEnvelopeHandlers(
  controller: EnvelopeController,
  transport: MockTransportOptions | MockLatencyOptions,
) {
  const simulate = createMockTransportSimulator(transport);
  return [
    createListHandler(controller, simulate),
    createSearchHandler(controller, simulate),
    createCreateHandler(controller, simulate),
    createTransitionHandler(controller, simulate, "send"),
    createTransitionHandler(controller, simulate, "cancel"),
  ];
}
