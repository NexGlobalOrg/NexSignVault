import { HttpResponse, http } from "msw";

import { parseJson } from "@nexsignvault/validation/json";

import type {
  DocumentControllerResponse,
  createDocumentController,
} from "@/documents/application/controllers/document-controller.js";
import {
  createMockTransportSimulator,
  withMockTransport,
  type MockLatencyOptions,
  type MockTransportOptions,
  type MockTransportSimulator,
} from "@/shared/adapters/http/mock-transport-simulation.js";

/**
 * Header containing the requested workspace scope.
 *
 * @remarks
 * Controllers validate the value before accessing document storage.
 *
 */
const workspaceHeaderName = "X-Workspace-Id";
/**
 * Workspace document collection route intercepted by the mock worker.
 *
 * @remarks
 * Both listing and upload share this canonical endpoint.
 *
 */
const documentCollectionPath = "*/api/v1/documents";
/**
 * Workspace-scoped individual document resource route.
 *
 * @remarks
 * PATCH and DELETE share the same canonical resource path.
 *
 */
const documentItemPath = "*/api/v1/documents/:documentId";

/**
 * Parses the single file accepted by the document multipart contract.
 *
 * @remarks
 * Unexpected fields and duplicate file parts are rejected together.
 *
 * @param request - HTTP request carrying the multipart body.
 *
 * @returns The only file, or null when the multipart shape is invalid.
 *
 * @throws {Error} If reading fails for a reason other than malformed form data.
 *
 */
async function readUploadedFile(request: Request): Promise<File | null> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch (error) {
    const isMalformedForm = error instanceof TypeError;
    if (!isMalformedForm) {
      throw error;
    }
    return null;
  }
  const entries = [...form.entries()];
  const onlyEntry = entries[0];
  const hasInvalidEntryCount = entries.length !== 1 || onlyEntry === undefined;
  if (hasInvalidEntryCount) {
    return null;
  }
  const [name, value] = onlyEntry;
  const isFile = typeof value !== "string";
  const isExpectedFile = name === "file" && isFile;
  return isExpectedFile ? value : null;
}

/**
 * Serializes a controller result using its documented response media type.
 *
 * @remarks
 * Binary responses retain the original content rather than JSON encoding it.
 *
 * @param result - Validated JSON, binary, or Problem Details response.
 *
 * @returns An MSW response preserving the controller status and body.
 *
 */
function toResponse(result: DocumentControllerResponse): Response {
  const isEmpty = result.contentType === undefined;
  if (isEmpty) {
    return new HttpResponse(null, { status: result.status });
  }
  const isPdf = result.contentType === "application/pdf";
  if (isPdf) {
    return new HttpResponse(result.body, {
      status: result.status,
      headers: { ["Content-Type"]: result.contentType },
    });
  }
  return HttpResponse.json(result.body, {
    status: result.status,
    headers: { ["Content-Type"]: result.contentType },
  });
}

/**
 * Builds document handlers over the framework-independent controller.
 *
 * @remarks
 * Centralized latency and failure simulation wraps every intercepted request.
 *
 * @param controller - Document application boundary for validated operations.
 *
 * @param transport - Centralized latency and failure simulation settings.
 *
 * @returns Upload, list, download, and mutation handlers for document paths.
 *
 */
export function createDocumentHandlers(
  controller: ReturnType<typeof createDocumentController>,
  transport: MockTransportOptions | MockLatencyOptions,
) {
  const simulate = createMockTransportSimulator(transport);
  return [
    createListRoute(controller, simulate),
    createUploadRoute(controller, simulate),
    createRenameRoute(controller, simulate),
    createRemoveRoute(controller, simulate),
    createDuplicateRoute(controller, simulate),
    createDownloadRoute(controller, simulate),
  ];
}

/**
 * Registers the workspace document collection list route.
 *
 * @remarks
 * Query parsing matches the production adapter's document query parameters.
 *
 * @param controller - Document application boundary.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The registered GET collection handler.
 *
 */
function createListRoute(
  controller: ReturnType<typeof createDocumentController>,
  simulate: MockTransportSimulator,
) {
  return http.get(
    documentCollectionPath,
    withMockTransport(simulate, async ({ request }) => {
      const url = new URL(request.url);
      const query = {
        search: url.searchParams.get("search") ?? undefined,
        sizeRange: url.searchParams.get("sizeRange") ?? "",
        page: url.searchParams.get("page") ?? "1",
        pageSize: url.searchParams.get("pageSize") ?? "25",
        sortBy: url.searchParams.get("sortBy") ?? "createdAt",
        sortOrder: url.searchParams.get("sortOrder") ?? "desc",
      };
      return toResponse(
        await controller.list(request.headers.get(workspaceHeaderName), query),
      );
    }),
  );
}

/**
 * Registers the workspace document multipart upload route.
 *
 * @remarks
 * Invalid multipart shapes are passed as null for controller validation.
 *
 * @param controller - Document application boundary.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The registered POST collection handler.
 *
 */
function createUploadRoute(
  controller: ReturnType<typeof createDocumentController>,
  simulate: MockTransportSimulator,
) {
  return http.post(
    documentCollectionPath,
    withMockTransport(simulate, async ({ request }) => {
      const file = await readUploadedFile(request);
      return toResponse(
        await controller.upload(request.headers.get(workspaceHeaderName), file),
      );
    }),
  );
}

/**
 * Registers the workspace document binary download route.
 *
 * @remarks
 * The controller validates workspace and document identity before read.
 *
 * @param controller - Document application boundary.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The registered GET content handler.
 *
 */
function createDownloadRoute(
  controller: ReturnType<typeof createDocumentController>,
  simulate: MockTransportSimulator,
) {
  return http.get(
    "*/api/v1/documents/:documentId/content",
    withMockTransport(simulate, async ({ request, params }) => {
      const documentId = params["documentId"];
      const hasDocumentId = typeof documentId === "string";
      const resolvedId = hasDocumentId ? documentId : "";
      return toResponse(
        await controller.download(
          request.headers.get(workspaceHeaderName),
          resolvedId,
        ),
      );
    }),
  );
}

/**
 * Registers the workspace-scoped document deletion route.
 *
 * @remarks
 * The controller validates both the workspace and document identifiers.
 *
 * @param controller - Document application boundary.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The registered DELETE handler.
 *
 */
function createRemoveRoute(
  controller: ReturnType<typeof createDocumentController>,
  simulate: MockTransportSimulator,
) {
  return http.delete(
    documentItemPath,
    withMockTransport(simulate, async ({ request, params }) => {
      const documentId = params["documentId"];
      const hasDocumentId = typeof documentId === "string";
      return toResponse(
        await controller.remove(
          request.headers.get(workspaceHeaderName),
          hasDocumentId ? documentId : "",
        ),
      );
    }),
  );
}

/**
 * Registers the route creating copies of a workspace document.
 *
 * @remarks
 * The controller validates workspace and source identity.
 *
 * @param controller - Document application boundary.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The registered POST copy handler.
 *
 */
function createDuplicateRoute(
  controller: ReturnType<typeof createDocumentController>,
  simulate: MockTransportSimulator,
) {
  return http.post(
    "*/api/v1/documents/:documentId/copies",
    withMockTransport(simulate, async ({ request, params }) => {
      const documentId = params["documentId"];
      const hasDocumentId = typeof documentId === "string";
      return toResponse(
        await controller.duplicate(
          request.headers.get(workspaceHeaderName),
          hasDocumentId ? documentId : "",
        ),
      );
    }),
  );
}

/**
 * Registers the JSON rename route with shared transport simulation.
 *
 * @remarks
 * Malformed JSON is passed as undefined so the controller can reject it.
 *
 * @param controller - Document application boundary.
 *
 * @param simulate - Shared mock transport latency and failure simulator.
 *
 * @returns The registered PATCH handler.
 *
 */
function createRenameRoute(
  controller: ReturnType<typeof createDocumentController>,
  simulate: MockTransportSimulator,
) {
  return http.patch(
    documentItemPath,
    withMockTransport(simulate, async ({ request, params }) => {
      const documentId = params["documentId"];
      const hasDocumentId = typeof documentId === "string";
      const body = parseJson(await request.text());
      const isJsonValid = body.success;
      return toResponse(
        await controller.rename(
          request.headers.get(workspaceHeaderName),
          hasDocumentId ? documentId : "",
          isJsonValid ? body.data : undefined,
        ),
      );
    }),
  );
}
