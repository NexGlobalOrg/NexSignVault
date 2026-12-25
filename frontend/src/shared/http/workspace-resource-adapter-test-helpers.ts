import { expect, vi } from "vitest";

import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * HTTP methods shared by workspace-scoped resource APIs.
 *
 * @remarks The test helper invokes these operations as application callers do.
 *
 */
interface WorkspaceResourceApi {
  /**
   * Lists matching workspace resources.
   *
   * @param search - Collection search query.
   *
   * @param status - Collection lifecycle filter.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The matching resource collection.
   *
   * @remarks The adapter validates every item before returning it.
   *
   */
  list(search: string, status: string, signal: AbortSignal): Promise<unknown>;

  /**
   * Creates one workspace resource.
   *
   * @param input - Feature-specific creation data.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The validated created resource.
   *
   * @remarks The request is sent to the versioned collection endpoint.
   *
   */
  create(input: unknown, signal: AbortSignal): Promise<unknown>;

  /**
   * Updates one workspace resource.
   *
   * @param id - Stable resource identifier.
   *
   * @param changes - Feature-specific fields to update.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The validated updated resource.
   *
   * @remarks The request targets the resource identifier path.
   *
   */
  update(id: string, changes: unknown, signal: AbortSignal): Promise<unknown>;

  /**
   * Creates a copy of one workspace resource.
   *
   * @param id - Stable source resource identifier.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The validated copied resource.
   *
   * @remarks The request uses the resource's nested copies endpoint.
   *
   */
  duplicate(id: string, signal: AbortSignal): Promise<unknown>;
}

/**
 * Fixture data for verifying one feature's workspace resource adapter.
 *
 * @remarks Each scenario keeps one feature's valid API records isolated.
 *
 */
export interface ResourceApiScenario {
  /**
   * Adapter exposed by the feature's application port.
   *
   * @remarks Tests invoke it through the same methods as application callers.
   *
   */
  readonly api: WorkspaceResourceApi;
  /**
   * Versioned collection endpoint.
   *
   * @remarks Assertions use it to detect path construction regressions.
   *
   */
  readonly endpoint: string;
  /**
   * Valid resource returned by successful list and mutation requests.
   *
   * @remarks Its shape must pass the feature's strict response schema.
   *
   */
  readonly resource: unknown;
  /**
   * Valid, distinct resource returned by duplication.
   *
   * @remarks Its distinct identifier verifies copy response validation.
   *
   */
  readonly copy: unknown;
  /**
   * Valid feature-specific create body.
   *
   * @remarks Assertions verify the adapter serializes this body unchanged.
   *
   */
  readonly createInput: unknown;
  /**
   * Valid feature-specific update body.
   *
   * @remarks Assertions verify the adapter serializes this body unchanged.
   *
   */
  readonly updateInput: unknown;
  /**
   * Name used by the adapter's normalized request error.
   *
   * @remarks It is asserted alongside the shared invalid-response failure code.
   *
   */
  readonly errorName: string;
}

/**
 * Search query that exercises URL-encoded query boundaries.
 *
 * @remarks The ampersand verifies query values are encoded independently.
 *
 */
export const SEARCH_QUERY = "agreement & contacts";
/**
 * Lifecycle filter forwarded unchanged to the resource API.
 *
 * @remarks It verifies that the adapter does not reinterpret filter values.
 *
 */
const STATUS_FILTER = "archived";
/**
 * Resource name used to verify update serialization.
 *
 * @remarks Both tested feature update contracts accept this value.
 *
 */
export const UPDATED_RESOURCE_NAME = "Updated resource";
/**
 * Valid timestamp accepted by the shared feature response schemas.
 *
 * @remarks Each fixture uses it for both creation and update metadata.
 *
 */
export const RESOURCE_TIMESTAMP = "2026-01-01T10:00:00.000Z";
/**
 * Valid UUID used by the source resource fixture.
 *
 * @remarks The API response schemas reject malformed identifiers.
 *
 */
const RESOURCE_ID = "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Header required to scope HTTP operations to a workspace.
 *
 * @remarks Every call must include the configured workspace identifier.
 *
 */
const WORKSPACE_HEADER = "X-Workspace-Id";
/**
 * Number of successful operations before malformed response scenarios.
 *
 * @remarks The order is list, create, update, and duplicate.
 *
 */
const SUCCESSFUL_REQUEST_COUNT = 4;
/**
 * Expected HTTP methods for the standard operation sequence.
 *
 * @remarks It checks the transport verb without coupling to implementation.
 *
 */
const EXPECTED_METHODS = ["GET", "POST", "PATCH", "POST"] as const;
/**
 * Workspace identifier returned by the shared test configuration.
 *
 * @remarks The request header assertion checks transport workspace scoping.
 *
 */
const WORKSPACE_ID = "workspace-a";

/**
 * Resolves the absolute URL from a fetch input.
 *
 * @param input - The URL, request, or URL string received by fetch.
 *
 * @returns The request's absolute URL, or an empty string when absent.
 *
 * @remarks Request objects expose their normalized URL as a dedicated field.
 *
 */
export function resolveRequestUrl(
  input: RequestInfo | URL | undefined,
): string {
  const isRequest = input instanceof Request;
  if (isRequest) {
    return input.url;
  }

  return input?.toString() ?? "";
}

/**
 * Verifies successful collection and mutation requests.
 *
 * @param scenario - Adapter and fixture data under test.
 *
 * @param fetchMock - Stubbed fetch function recording adapter requests.
 *
 * @param signal - Cancellation signal passed through every operation.
 *
 * @returns A promise that settles after request and response assertions.
 *
 * @remarks URL and metadata checks are delegated to focused assertion helpers.
 *
 */
async function verifySuccessfulRequests(
  scenario: ResourceApiScenario,
  fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
  signal: AbortSignal,
): Promise<void> {
  await expect(
    scenario.api.list(SEARCH_QUERY, STATUS_FILTER, signal),
  ).resolves.toEqual({ items: [scenario.resource] });
  await expect(
    scenario.api.create(scenario.createInput, signal),
  ).resolves.toEqual(scenario.resource);
  await expect(
    scenario.api.update(RESOURCE_ID, scenario.updateInput, signal),
  ).resolves.toEqual(scenario.resource);
  await expect(scenario.api.duplicate(RESOURCE_ID, signal)).resolves.toEqual(
    scenario.copy,
  );
  verifyRequestUrls(scenario, fetchMock);
  verifyRequestMetadata(fetchMock, signal);
}

/**
 * Confirms endpoint paths and collection query construction.
 *
 * @param scenario - Adapter and fixture data under test.
 *
 * @param fetchMock - Stubbed fetch function recording adapter requests.
 *
 * @returns Nothing; failures are reported through Vitest assertions.
 *
 * @remarks Search and status are asserted independently from endpoint paths.
 *
 */
function verifyRequestUrls(
  scenario: ResourceApiScenario,
  fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
): void {
  const [listInput, createInput, updateInput, copyInput] =
    fetchMock.mock.calls.map(([input]) => input);
  const searchParams = new URL(resolveRequestUrl(listInput), "http://localhost")
    .searchParams;

  expect(searchParams.get("search")).toBe(SEARCH_QUERY);
  expect(searchParams.get("status")).toBe(STATUS_FILTER);
  expect(resolveRequestUrl(listInput)).toContain(`${scenario.endpoint}?`);
  expect(resolveRequestUrl(createInput)).toBe(scenario.endpoint);
  expect(resolveRequestUrl(updateInput)).toBe(
    `${scenario.endpoint}/${RESOURCE_ID}`,
  );
  expect(resolveRequestUrl(copyInput)).toBe(
    `${scenario.endpoint}/${RESOURCE_ID}/copies`,
  );
}

/**
 * Checks required workspace headers, HTTP methods, and cancellation signals.
 *
 * @param fetchMock - Stubbed fetch function recording adapter requests.
 *
 * @param signal - Cancellation signal passed through every operation.
 *
 * @returns Nothing; failures are reported through Vitest assertions.
 *
 * @remarks The first four calls represent one complete success-path sequence.
 *
 */
function verifyRequestMetadata(
  fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
  signal: AbortSignal,
): void {
  for (const [index, [, init]] of fetchMock.mock.calls
    .slice(0, SUCCESSFUL_REQUEST_COUNT)
    .entries()) {
    expect(init?.method).toBe(EXPECTED_METHODS[index]);
    expect(new Headers(init?.headers).get(WORKSPACE_HEADER)).toBe(WORKSPACE_ID);
    expect(init?.signal).toBe(signal);
  }
}

/**
 * Checks that each operation rejects its malformed successful response.
 *
 * @param scenario - Adapter and fixture data under test.
 *
 * @param fetchMock - Stubbed fetch function recording adapter requests.
 *
 * @param signal - Cancellation signal passed through every operation.
 *
 * @returns A promise that settles after all invalid-response assertions.
 *
 * @remarks Each malformed payload must produce the normalized adapter failure.
 *
 */
async function verifyInvalidResponses(
  scenario: ResourceApiScenario,
  fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
  signal: AbortSignal,
): Promise<void> {
  const failure = { errorCode: frontendErrorCodes.invalidApiResponse };
  fetchMock
    .mockResolvedValueOnce(Response.json({ items: [] }, { status: 201 }))
    .mockResolvedValueOnce(Response.json({}, { status: 201 }))
    .mockResolvedValueOnce(Response.json({}, { status: 200 }))
    .mockResolvedValueOnce(Response.json({}, { status: 201 }));

  await expect(
    scenario.api.list(SEARCH_QUERY, STATUS_FILTER, signal),
  ).rejects.toMatchObject({ name: scenario.errorName, failure });
  await expect(
    scenario.api.create(scenario.createInput, signal),
  ).rejects.toMatchObject({ name: scenario.errorName, failure });
  await expect(
    scenario.api.update(RESOURCE_ID, scenario.updateInput, signal),
  ).rejects.toMatchObject({ name: scenario.errorName, failure });
  await expect(
    scenario.api.duplicate(RESOURCE_ID, signal),
  ).rejects.toMatchObject({ name: scenario.errorName, failure });
}

/**
 * Runs success and invalid-response checks for one feature adapter.
 *
 * @param scenario - Endpoint, fixture data, and adapter under test.
 *
 * @returns A promise that settles after success and failure assertions.
 *
 * @remarks The test stubs fetch while preserving adapter response validation.
 *
 */
export async function verifyWorkspaceResourceApi(
  scenario: ResourceApiScenario,
): Promise<void> {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ items: [scenario.resource] }))
    .mockResolvedValueOnce(Response.json(scenario.resource, { status: 201 }))
    .mockResolvedValueOnce(Response.json(scenario.resource))
    .mockResolvedValueOnce(Response.json(scenario.copy, { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;

  await verifySuccessfulRequests(scenario, fetchMock, signal);
  await verifyInvalidResponses(scenario, fetchMock, signal);
}
