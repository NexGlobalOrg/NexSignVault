import {
  templateCollectionSchema,
  templateSchema,
} from "@nexsignvault/validation/templates";

import { getAppConfig } from "@/config/app-config.js";
import {
  TemplateRequestError,
  type TemplatePort,
} from "@/modules/templates/application/template-port.js";
import { createWorkspaceJsonTransport } from "@/shared/http/workspace-json-transport.js";

/**
 * HTTP status returned when a template request succeeds without creation.
 *
 * @remarks
 * Collection and update operations use this canonical success status.
 *
 */
const successfulStatusCode = 200;
/**
 * HTTP status returned when a template is created or copied.
 *
 * @remarks
 * Creation and duplication return a new workspace-owned resource.
 *
 */
const createdStatusCode = 201;

/**
 * Workspace-aware transport configured for template request errors.
 *
 * @remarks Template response schemas remain validated in this adapter.
 *
 */
const { invalid, request, readJson } = createWorkspaceJsonTransport(
  () => getAppConfig().workspaceId,
  (failure) => new TemplateRequestError(failure),
);

/**
 * Contract-backed template HTTP adapter.
 *
 * @remarks
 * Requests carry the active workspace scope and validate every response before
 * returning a template to application code.
 *
 */
export const templateApi: TemplatePort = {
  async list(search, status, signal) {
    const params = new URLSearchParams({ search, status });
    const response = await request(`/api/v1/templates?${params}`, signal, {
      method: "GET",
    });
    const parsed = templateCollectionSchema.safeParse(
      await readJson(response, signal),
    );
    const isResponseValid =
      response.status === successfulStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
  async create(input, signal) {
    const response = await request("/api/v1/templates", signal, {
      method: "POST",
      body: JSON.stringify(input),
    });
    const parsed = templateSchema.safeParse(await readJson(response, signal));
    const isResponseValid =
      response.status === createdStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
  async update(id, changes, signal) {
    const response = await request(
      `/api/v1/templates/${encodeURIComponent(id)}`,
      signal,
      {
        method: "PATCH",
        body: JSON.stringify(changes),
      },
    );
    const parsed = templateSchema.safeParse(await readJson(response, signal));
    const isResponseValid =
      response.status === successfulStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
  async duplicate(id, signal) {
    const response = await request(
      `/api/v1/templates/${encodeURIComponent(id)}/copies`,
      signal,
      { method: "POST" },
    );
    const parsed = templateSchema.safeParse(await readJson(response, signal));
    const isResponseValid =
      response.status === createdStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
};
