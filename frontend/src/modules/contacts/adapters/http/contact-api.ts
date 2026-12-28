import {
  contactCollectionSchema,
  contactSchema,
} from "@nexsignvault/validation/contacts";
import type { ListContactsQuery } from "@nexsignvault/validation/contacts";

import { getAppConfig } from "@/config/app-config.js";
import {
  ContactRequestError,
  type ContactPort,
} from "@/modules/contacts/application/contact-port.js";
import { createWorkspaceJsonTransport } from "@/shared/http/workspace-json-transport.js";

/**
 * HTTP status returned when a contact request succeeds without creation.
 *
 * @remarks
 * Collection and update operations use this canonical success status.
 *
 */
const successfulStatusCode = 200;
/**
 * HTTP status returned when a contact is created or copied.
 *
 * @remarks
 * Creation and duplication return a new workspace-owned resource.
 *
 */
const createdStatusCode = 201;

/**
 * Workspace-aware transport configured for contact request errors.
 *
 * @remarks Contact response schemas remain validated in this adapter.
 *
 */
const { invalid, request, readJson } = createWorkspaceJsonTransport(
  () => getAppConfig().workspaceId,
  (failure) => new ContactRequestError(failure),
);

/**
 * Serializes normalized paginated contact query values for the HTTP endpoint.
 *
 * @remarks
 * Search is omitted when empty so the endpoint applies its canonical default.
 *
 * @param query - Validated contact search, filter, sort and pagination values.
 *
 * @returns Query parameters accepted by the canonical contacts list operation.
 *
 */
function createContactListParams(query: ListContactsQuery): URLSearchParams {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
    status: query.status,
  });
  const search = query.search;
  const hasSearch = search !== undefined && search.length > 0;
  if (hasSearch) {
    params.set("search", search);
  }
  return params;
}

/**
 * Contract-backed contact HTTP adapter.
 *
 * @remarks
 * Requests carry the active workspace scope and validate every response before
 * returning a contact to application code.
 *
 */
export const contactApi: ContactPort = {
  async list(query, signal) {
    const params = createContactListParams(query);
    const response = await request(`/api/v1/contacts?${params}`, signal, {
      method: "GET",
    });
    const parsed = contactCollectionSchema.safeParse(
      await readJson(response, signal),
    );
    const isResponseValid =
      response.status === successfulStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
  async create(input, signal) {
    const response = await request("/api/v1/contacts", signal, {
      method: "POST",
      body: JSON.stringify(input),
    });
    const parsed = contactSchema.safeParse(await readJson(response, signal));
    const isResponseValid =
      response.status === createdStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
  async update(id, changes, signal) {
    const response = await request(
      `/api/v1/contacts/${encodeURIComponent(id)}`,
      signal,
      {
        method: "PATCH",
        body: JSON.stringify(changes),
      },
    );
    const parsed = contactSchema.safeParse(await readJson(response, signal));
    const isResponseValid =
      response.status === successfulStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
  async duplicate(id, signal) {
    const response = await request(
      `/api/v1/contacts/${encodeURIComponent(id)}/copies`,
      signal,
      { method: "POST" },
    );
    const parsed = contactSchema.safeParse(await readJson(response, signal));
    const isResponseValid =
      response.status === createdStatusCode && parsed.success;
    if (!isResponseValid) throw invalid();
    return parsed.data;
  },
};
