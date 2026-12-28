import { afterEach, expect, it, vi } from "vitest";

import { paginationConstraints } from "@nexsignvault/contracts";
import type {
  Contact,
  ContactCollection,
  ListContactsQuery,
} from "@nexsignvault/validation/contacts";

import { contactApi } from "@/modules/contacts/adapters/http/contact-api.js";
import { ContactRequestError } from "@/modules/contacts/application/contact-port.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  RESOURCE_TIMESTAMP,
  SEARCH_QUERY,
  UPDATED_RESOURCE_NAME,
  resolveRequestUrl,
} from "@/shared/http/workspace-resource-adapter-test-helpers.js";

/**
 * Workspace identifier returned by the adapter configuration mock.
 *
 * @remarks Hoisting makes the value available when Vitest evaluates modules.
 *
 */
const config = vi.hoisted(() => ({ workspaceId: "workspace-a" }));

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: config.workspaceId }),
}));

/**
 * Workspace identifier asserted on every adapter request header.
 *
 * @remarks It mirrors the workspace returned by the configuration mock.
 *
 */
const WORKSPACE_ID = config.workspaceId;
/**
 * Header carrying the active workspace identifier.
 *
 * @remarks Request metadata assertions verify transport workspace scoping.
 *
 */
const WORKSPACE_HEADER = "X-Workspace-Id";
/**
 * Base origin used to parse recorded adapter request URLs.
 *
 * @remarks Adapter endpoints are workspace-relative paths.
 *
 */
const REQUEST_BASE_URL = "http://localhost";
/**
 * Versioned collection endpoint used by every contact operation.
 *
 * @remarks Path assertions detect collection route regressions.
 *
 */
const CONTACTS_ENDPOINT = "/api/v1/contacts";
/**
 * HTTP verbs expected for contact collection operations.
 *
 * @remarks Each adapter operation uses its canonical REST verb.
 *
 */
const HTTP_METHODS = {
  get: "GET",
  post: "POST",
  patch: "PATCH",
} as const;
/**
 * HTTP status returned for successful reads and updates.
 *
 * @remarks Update bodies are expected to use this success status.
 *
 */
const SUCCESS_STATUS = 200;
/**
 * HTTP status returned for successful creation and duplication.
 *
 * @remarks Creation scenarios must return this canonical status.
 *
 */
const CREATED_STATUS = 201;
/**
 * Status filter serialized into the paginated contact query.
 *
 * @remarks The value verifies the adapter forwards the filter unchanged.
 *
 */
const CONTACT_STATUS_FILTER = "archived";
/**
 * Sort field serialized into the paginated contact query.
 *
 * @remarks The value verifies the adapter forwards the requested ordering.
 *
 */
const CONTACT_SORT_FIELD = "updatedAt";

/**
 * Valid source identifier used by contact adapter fixtures.
 *
 * @remarks It matches the canonical contact response schema.
 *
 */
const RESOURCE_ID = "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Valid, distinct identifier used by the duplicate response.
 *
 * @remarks Contact duplication must return a new resource identity.
 *
 */
const COPY_ID = "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7";

/**
 * Contact record accepted by the HTTP response schema.
 *
 * @remarks The complete record is returned for each successful operation.
 *
 */
const CONTACT: Contact = {
  id: RESOURCE_ID,
  name: "Mariana",
  email: "mariana@example.com",
  company: "Acme",
  status: "active",
  createdAt: RESOURCE_TIMESTAMP,
  updatedAt: RESOURCE_TIMESTAMP,
};

/**
 * Distinct contact returned by the duplicate operation.
 *
 * @remarks Its changed identifier exercises copy response validation.
 *
 */
const CONTACT_COPY: Contact = {
  ...CONTACT,
  id: COPY_ID,
  name: "Mariana (copy)",
};

/**
 * Paginated collection returned by the list operation.
 *
 * @remarks The metadata matches the maximum page size used by the query.
 *
 */
const CONTACT_COLLECTION: ContactCollection = {
  items: [CONTACT],
  page: paginationConstraints.defaultPage,
  pageSize: paginationConstraints.maximumPageSize,
  totalItems: 1,
  totalPages: 1,
};

/**
 * Normalized paginated query used by list adapter assertions.
 *
 * @remarks Search and status values verify query parameter serialization.
 *
 */
const CONTACT_LIST_QUERY: ListContactsQuery = {
  page: paginationConstraints.defaultPage,
  pageSize: paginationConstraints.maximumPageSize,
  sortBy: CONTACT_SORT_FIELD,
  sortOrder: paginationConstraints.defaultSortOrder,
  status: CONTACT_STATUS_FILTER,
  search: SEARCH_QUERY,
};

/**
 * Valid creation body sent to the contact collection endpoint.
 *
 * @remarks It verifies the adapter serializes the body unchanged.
 *
 */
const CREATE_INPUT = {
  name: CONTACT.name,
  email: CONTACT.email,
  company: CONTACT.company,
};

/**
 * Valid update body sent to a single contact resource.
 *
 * @remarks It verifies the adapter serializes partial changes unchanged.
 *
 */
const UPDATE_INPUT = { name: UPDATED_RESOURCE_NAME };

/**
 * Failure normalized from a malformed contact HTTP response.
 *
 * @remarks The adapter normalizes every invalid response to this failure.
 *
 */
const INVALID_RESPONSE_FAILURE = {
  errorCode: frontendErrorCodes.invalidApiResponse,
  fieldErrors: [],
};

/**
 * Error name used to identify normalized contact request failures.
 *
 * @remarks It derives from the application-owned contact request error.
 *
 */
const INVALID_RESPONSE_NAME = new ContactRequestError(INVALID_RESPONSE_FAILURE)
  .name;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Stubs fetch with sequential JSON responses for adapter scenarios.
 *
 * @param responses - Responses returned by successive fetch calls.
 *
 * @returns The typed fetch spy installed as the global fetch.
 *
 * @remarks Each response is consumed once so scenarios remain deterministic.
 *
 */
function stubFetchResponses(responses: readonly Response[]) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/**
 * Resolves the first fetch call into its parsed URL and options.
 *
 * @param fetchMock - Stubbed fetch that recorded one adapter request.
 *
 * @returns The parsed request URL and initialization metadata.
 *
 * @remarks Each focused adapter scenario performs exactly one request.
 *
 */
function resolveRequest(fetchMock: ReturnType<typeof vi.fn<typeof fetch>>) {
  const [input, init] = fetchMock.mock.calls[0] ?? [];
  return {
    url: new URL(resolveRequestUrl(input), REQUEST_BASE_URL),
    init,
  };
}

/**
 * Asserts workspace scoping, cancellation signal, and HTTP method metadata.
 *
 * @param init - Request initialization captured from the stubbed fetch call.
 *
 * @param method - Expected HTTP verb for the operation.
 *
 * @param signal - Cancellation signal passed by the adapter caller.
 *
 * @returns Nothing; assertions fail through Vitest expectations.
 *
 * @remarks Each operation forwards the caller signal and active workspace.
 *
 */
function expectWorkspaceRequest(
  init: RequestInit | undefined,
  method: string,
  signal: AbortSignal,
) {
  expect(init?.method).toBe(method);
  expect(new Headers(init?.headers).get(WORKSPACE_HEADER)).toBe(WORKSPACE_ID);
  expect(init?.signal).toBe(signal);
}

/**
 * Asserts that a contact operation rejects a malformed HTTP response.
 *
 * @param operation - Contact adapter promise resolving to a validated record.
 *
 * @returns A promise that settles after the rejection assertion.
 *
 * @remarks Every invalid response surfaces the normalized contact failure.
 *
 */
async function expectInvalidResponse(
  operation: Promise<unknown>,
): Promise<void> {
  await expect(operation).rejects.toMatchObject({
    name: INVALID_RESPONSE_NAME,
    failure: INVALID_RESPONSE_FAILURE,
  });
}

it("lists contacts through the paginated workspace endpoint", async () => {
  const fetchMock = stubFetchResponses([Response.json(CONTACT_COLLECTION)]);
  const signal = new AbortController().signal;

  await expect(contactApi.list(CONTACT_LIST_QUERY, signal)).resolves.toEqual(
    CONTACT_COLLECTION,
  );

  const request = resolveRequest(fetchMock);
  const searchParams = request.url.searchParams;
  expect(request.url.pathname).toBe(CONTACTS_ENDPOINT);
  expect(searchParams.get("page")).toBe(
    String(paginationConstraints.defaultPage),
  );
  expect(searchParams.get("pageSize")).toBe(
    String(paginationConstraints.maximumPageSize),
  );
  expect(searchParams.get("sortBy")).toBe(CONTACT_SORT_FIELD);
  expect(searchParams.get("sortOrder")).toBe(
    paginationConstraints.defaultSortOrder,
  );
  expect(searchParams.get("status")).toBe(CONTACT_STATUS_FILTER);
  expect(searchParams.get("search")).toBe(SEARCH_QUERY);
  expectWorkspaceRequest(request.init, HTTP_METHODS.get, signal);
});

it("creates a contact through the workspace collection endpoint", async () => {
  const fetchMock = stubFetchResponses([
    Response.json(CONTACT, { status: CREATED_STATUS }),
  ]);
  const signal = new AbortController().signal;

  await expect(contactApi.create(CREATE_INPUT, signal)).resolves.toEqual(
    CONTACT,
  );

  const request = resolveRequest(fetchMock);
  expect(request.url.pathname).toBe(CONTACTS_ENDPOINT);
  expect(request.init?.body).toBe(JSON.stringify(CREATE_INPUT));
  expectWorkspaceRequest(request.init, HTTP_METHODS.post, signal);
});

it("updates a contact through its resource endpoint", async () => {
  const fetchMock = stubFetchResponses([Response.json(CONTACT)]);
  const signal = new AbortController().signal;

  await expect(
    contactApi.update(RESOURCE_ID, UPDATE_INPUT, signal),
  ).resolves.toEqual(CONTACT);

  const request = resolveRequest(fetchMock);
  expect(request.url.pathname).toBe(`${CONTACTS_ENDPOINT}/${RESOURCE_ID}`);
  expect(request.init?.body).toBe(JSON.stringify(UPDATE_INPUT));
  expectWorkspaceRequest(request.init, HTTP_METHODS.patch, signal);
});

it("duplicates a contact through its copies endpoint", async () => {
  const fetchMock = stubFetchResponses([
    Response.json(CONTACT_COPY, { status: CREATED_STATUS }),
  ]);
  const signal = new AbortController().signal;

  await expect(contactApi.duplicate(RESOURCE_ID, signal)).resolves.toEqual(
    CONTACT_COPY,
  );

  const request = resolveRequest(fetchMock);
  expect(request.url.pathname).toBe(
    `${CONTACTS_ENDPOINT}/${RESOURCE_ID}/copies`,
  );
  expectWorkspaceRequest(request.init, HTTP_METHODS.post, signal);
});

it("rejects malformed contact collection responses", async () => {
  stubFetchResponses([
    Response.json({ items: [] }),
    Response.json(CONTACT_COLLECTION, { status: CREATED_STATUS }),
  ]);
  const signal = new AbortController().signal;

  await expectInvalidResponse(contactApi.list(CONTACT_LIST_QUERY, signal));
  await expectInvalidResponse(contactApi.list(CONTACT_LIST_QUERY, signal));
});

it("rejects malformed contact mutation responses", async () => {
  stubFetchResponses([
    Response.json(CONTACT, { status: SUCCESS_STATUS }),
    Response.json({}, { status: SUCCESS_STATUS }),
    Response.json(CONTACT_COPY, { status: SUCCESS_STATUS }),
  ]);
  const signal = new AbortController().signal;

  await expectInvalidResponse(contactApi.create(CREATE_INPUT, signal));
  await expectInvalidResponse(
    contactApi.update(RESOURCE_ID, UPDATE_INPUT, signal),
  );
  await expectInvalidResponse(contactApi.duplicate(RESOURCE_ID, signal));
});

it("preserves escaped search text in the contact collection request", async () => {
  const fetchMock = stubFetchResponses([Response.json(CONTACT_COLLECTION)]);

  await contactApi.list(CONTACT_LIST_QUERY, new AbortController().signal);

  const [requestUrl] = fetchMock.mock.calls[0] ?? [];
  expect(resolveRequestUrl(requestUrl)).toContain(
    "search=agreement+%26+contacts",
  );
});
