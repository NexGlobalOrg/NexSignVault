import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { ErrorCodes, envelopeStatuses } from "@nexsignvault/contracts";
import { envelopeListConstraints } from "@nexsignvault/contracts/envelope-list-constraints";
import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import { demoEnvelopeFixtures } from "@/envelopes/data/demo-envelope-fixtures.js";
import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";
import { envelopeHandlers, resetMockEnvelopeData } from "@/testing.js";

/**
 * Workspace header used by mock endpoint integration scenarios.
 *
 * @remarks
 * The same header is passed to the list and compatible create operations.
 *
 */
const WORKSPACE_HEADER_NAME = "X-Workspace-Id";
/**
 * JSON request content-type header and media type for create tests.
 *
 * @remarks
 * Fetch uses these values to exercise the handler's JSON parsing boundary.
 *
 */
const CONTENT_TYPE_HEADER_NAME = "Content-Type";
/**
 * JSON media type for the mock create-request body.
 *
 * @remarks
 * The handler parses request text only when this HTTP content type is used.
 *
 */
const JSON_CONTENT_TYPE = "application/json";
/**
 * Fixture title asserted by list filter and sorting integration scenarios.
 *
 * @remarks
 * It matches the stable demo fixture used to seed the mock workspace.
 *
 */
const SEEDED_ENVELOPE_TITLE = "Services agreement";
/**
 * Title persisted by the successful create integration scenario.
 *
 * @remarks
 * Later list responses are expected to retain this value unchanged.
 *
 */
const CREATED_ENVELOPE_TITLE = "Mock backend contract";
/**
 * Recipient address repeated by successful create test assertions.
 *
 * @remarks
 * The value is reserved for test data and cannot receive real email.
 *
 */
const TEST_RECIPIENT_EMAIL = "recipient@example.test";
/**
 * Lifecycle values represented by the mock API's aggregate active filter.
 *
 * @remarks
 * Expected list counts are computed from the same semantic API status set.
 *
 */
const inProgressStatuses: readonly EnvelopeListItem["status"][] = [
  envelopeStatuses.awaitingSignature,
  envelopeStatuses.inReview,
  envelopeStatuses.expiringSoon,
];

/**
 * Versioned list endpoint used by mock API integration tests.
 *
 * @remarks
 * The wildcard handler accepts the same origin-independent browser path.
 *
 */
const ENVELOPE_LIST_ENDPOINT = "http://localhost:5173/api/v1/envelopes";
/**
 * Local endpoint used by global-search handler tests.
 *
 * @remarks
 * Integration cases verify that the endpoint returns only persisted matches.
 *
 */
const GLOBAL_SEARCH_ENDPOINT = "http://localhost:5173/api/v1/search";
/**
 * Seeded envelope identifier used to check stable search ranking.
 *
 * @remarks
 * The seeded record is used to assert stable ranking across endpoint cases.
 *
 */
const SEARCH_ENVELOPE_ID = "NX-2025-084";
/**
 * Private workspace scope used to isolate persisted search data.
 *
 * @remarks
 * The private workspace cases use this isolated cache and persistence scope.
 *
 */
const PRIVATE_WORKSPACE_ID = "workspace-private";
/**
 * Reserved test email associated with the private workspace fixture.
 *
 * @remarks
 * This reserved test recipient is never used for real email delivery.
 *
 */
const PRIVATE_WORKSPACE_RECIPIENT = "owner@example.test";
/**
 * Compatible create endpoint retained for existing API clients.
 *
 * @remarks
 * Creation remains available at its pre-versioned route.
 *
 */
const ENVELOPE_CREATE_ENDPOINT = "http://localhost:5173/api/envelopes";
/**
 * Strict MSW server used to exercise the package-owned HTTP adapter.
 *
 * @remarks
 * Unhandled requests fail instead of reaching a real network.
 *
 */
const server = setupServer(...envelopeHandlers);

/**
 * Reads a lifecycle status from one list response item.
 *
 * @remarks
 * Keeping this projection named makes the expected order explicit in the
 * repeated-status filtering assertion.
 *
 * @param item - List response entry returned by the mock API.
 *
 * @param item.status - Stable lifecycle identifier in the list response.
 *
 * @returns The entry's stable API status identifier.
 *
 */
function getEnvelopeStatus(item: {
  /**
   * Stable lifecycle identifier in the list response.
   *
   * @remarks
   * The assertion compares this exact value without presentation mapping.
   *
   */
  readonly status: string;
}): string {
  return item.status;
}

/**
 * Enables the strict mock server before package request scenarios run.
 *
 * @remarks
 * A strict listener prevents unhandled test requests from reaching the network.
 *
 */
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

beforeEach(async () => {
  await resetMockEnvelopeData();
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

describe("mock envelope API list operation", () => {
  it("returns deterministic persisted records and workspace summary", async () => {
    const expectedSummary = {
      total: demoEnvelopeFixtures.length,
      inProgress: demoEnvelopeFixtures.filter(({ status }) =>
        inProgressStatuses.includes(status),
      ).length,
      completed: demoEnvelopeFixtures.filter(
        ({ status }) => status === envelopeStatuses.completed,
      ).length,
      draft: demoEnvelopeFixtures.filter(
        ({ status }) => status === envelopeStatuses.draft,
      ).length,
    };
    const response = await fetch(ENVELOPE_LIST_ENDPOINT, {
      headers: {
        [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
      },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      page: 1,
      pageSize: envelopeListConstraints.defaultPageSize,
      totalItems: demoEnvelopeFixtures.length,
      totalPages: Math.ceil(
        demoEnvelopeFixtures.length / envelopeListConstraints.defaultPageSize,
      ),
      summary: expectedSummary,
    });
    expect(body.items[0]).toMatchObject({
      id: SEARCH_ENVELOPE_ID,
      title: SEEDED_ENVELOPE_TITLE,
      status: "awaiting_signature",
    });
  });

  it("filters, sorts, and paginates using the canonical query", async () => {
    const inProgressEnvelopeCount = demoEnvelopeFixtures.filter(({ status }) =>
      inProgressStatuses.includes(status),
    ).length;
    const query = new URLSearchParams({
      status: "in_progress",
      page: "2",
      pageSize: "1",
      sortBy: "title",
      sortOrder: "asc",
    });

    const response = await fetch(
      `${ENVELOPE_LIST_ENDPOINT}?${query.toString()}`,
      {
        headers: {
          [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
        },
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      page: 2,
      pageSize: 1,
      totalItems: inProgressEnvelopeCount,
      totalPages: inProgressEnvelopeCount,
    });
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      title: "Demo agreement 001",
      status: envelopeStatuses.awaitingSignature,
    });
  });

  it("preserves repeated status parameters for multi-status filtering", async () => {
    const selectedStatuses: readonly EnvelopeListItem["status"][] = [
      envelopeStatuses.completed,
      envelopeStatuses.draft,
    ];
    const matchingFixtureCount = demoEnvelopeFixtures.filter(({ status }) =>
      selectedStatuses.includes(status),
    ).length;
    const query = new URLSearchParams();
    query.append("status", "completed");
    query.append("status", "draft");
    const response = await fetch(
      `${ENVELOPE_LIST_ENDPOINT}?${query.toString()}`,
      {
        headers: {
          [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
        },
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      pageSize: envelopeListConstraints.defaultPageSize,
      totalItems: matchingFixtureCount,
      totalPages: Math.ceil(
        matchingFixtureCount / envelopeListConstraints.defaultPageSize,
      ),
    });
    expect(body.items.slice(0, 2).map(getEnvelopeStatus)).toEqual([
      "completed",
      "draft",
    ]);
  });

  it("returns stable Problem Details for missing workspace scope", async () => {
    const response = await fetch(ENVELOPE_LIST_ENDPOINT);
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(body).toMatchObject({
      errorCode: ErrorCodes.WorkspaceAccessDenied,
      status: 403,
    });
  });

  it("returns stable Problem Details for invalid query parameters", async () => {
    const response = await fetch(`${ENVELOPE_LIST_ENDPOINT}?pageSize=101`, {
      headers: {
        [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
      },
    });
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body).toMatchObject({
      errorCode: ErrorCodes.ValidationFailed,
      status: 422,
    });
    expect(body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "pageSize" })]),
    );
  });
});

describe("mock global search API operation", () => {
  it("searches persisted envelopes case-insensitively and respects the result limit", async () => {
    const query = new URLSearchParams({ q: "SERVICES", limit: "1" });
    const response = await fetch(
      `${GLOBAL_SEARCH_ENDPOINT}?${query.toString()}`,
      {
        headers: {
          [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
        },
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      total: 1,
      hasMore: false,
      items: [
        {
          id: SEARCH_ENVELOPE_ID,
          title: SEEDED_ENVELOPE_TITLE,
        },
      ],
    });
  });

  it("ranks matching persisted recipients and reports when results are truncated", async () => {
    const query = new URLSearchParams({ q: "example.test", limit: "1" });
    const response = await fetch(
      `${GLOBAL_SEARCH_ENDPOINT}?${query.toString()}`,
      {
        headers: {
          [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
        },
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      total: demoEnvelopeFixtures.length,
      hasMore: true,
      items: [{ id: SEARCH_ENVELOPE_ID }],
    });
  });

  it("does not return records owned by a different workspace", async () => {
    await fetch(ENVELOPE_CREATE_ENDPOINT, {
      body: JSON.stringify({
        title: "Private search agreement",
        recipientEmail: PRIVATE_WORKSPACE_RECIPIENT,
      }),
      headers: {
        [CONTENT_TYPE_HEADER_NAME]: JSON_CONTENT_TYPE,
        [WORKSPACE_HEADER_NAME]: PRIVATE_WORKSPACE_ID,
      },
      method: "POST",
    });
    const query = new URLSearchParams({ q: "private" });
    const response = await fetch(
      `${GLOBAL_SEARCH_ENDPOINT}?${query.toString()}`,
      {
        headers: {
          [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
        },
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ items: [], total: 0, hasMore: false });
  });

  it("rejects missing workspace scope and invalid search parameters", async () => {
    const missingWorkspaceResponse = await fetch(
      `${GLOBAL_SEARCH_ENDPOINT}?q=services`,
    );
    const missingWorkspaceBody = await missingWorkspaceResponse.json();
    const invalidQuery = new URLSearchParams({ q: "a", limit: "21" });
    const invalidResponse = await fetch(
      `${GLOBAL_SEARCH_ENDPOINT}?${invalidQuery.toString()}`,
      {
        headers: {
          [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
        },
      },
    );
    const invalidBody = await invalidResponse.json();

    expect(missingWorkspaceResponse.status).toBe(403);
    expect(missingWorkspaceBody).toMatchObject({
      errorCode: ErrorCodes.WorkspaceAccessDenied,
      status: 403,
    });
    expect(invalidResponse.status).toBe(422);
    expect(invalidBody).toMatchObject({
      errorCode: ErrorCodes.ValidationFailed,
      status: 422,
    });
    expect(invalidBody.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "q" }),
        expect.objectContaining({ field: "limit" }),
      ]),
    );
  });
});

describe("mock envelope API creation compatibility", () => {
  it("persists created envelopes so later list requests include them", async () => {
    const createResponse = await fetch(ENVELOPE_CREATE_ENDPOINT, {
      body: JSON.stringify({
        title: CREATED_ENVELOPE_TITLE,
        recipientEmail: TEST_RECIPIENT_EMAIL,
      }),
      headers: { [CONTENT_TYPE_HEADER_NAME]: JSON_CONTENT_TYPE },
      method: "POST",
    });
    const createdEnvelope = await createResponse.json();
    const listResponse = await fetch(ENVELOPE_LIST_ENDPOINT, {
      headers: {
        [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
      },
    });
    const collection = await listResponse.json();

    expect(createResponse.status).toBe(201);
    expect(createdEnvelope).toMatchObject({
      title: CREATED_ENVELOPE_TITLE,
      recipientEmail: TEST_RECIPIENT_EMAIL,
      status: "draft",
    });
    expect(collection.totalItems).toBe(
      demoEnvelopeFixtures.length + mockEnvelopeConstants.sequenceIncrement,
    );
    expect(collection.items[0]).toMatchObject({
      id: createdEnvelope.id,
      title: CREATED_ENVELOPE_TITLE,
    });
  });

  it("keeps records isolated between workspace identifiers", async () => {
    await fetch(ENVELOPE_CREATE_ENDPOINT, {
      body: JSON.stringify({
        title: "Private workspace agreement",
        recipientEmail: PRIVATE_WORKSPACE_RECIPIENT,
      }),
      headers: {
        [CONTENT_TYPE_HEADER_NAME]: JSON_CONTENT_TYPE,
        [WORKSPACE_HEADER_NAME]: PRIVATE_WORKSPACE_ID,
      },
      method: "POST",
    });
    const response = await fetch(`${ENVELOPE_LIST_ENDPOINT}?search=Private`, {
      headers: {
        [WORKSPACE_HEADER_NAME]: mockEnvelopeConstants.demoWorkspaceId,
      },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.totalItems).toBe(0);
    expect(body.items).toEqual([]);
  });

  it("returns a stable problem code for invalid JSON", async () => {
    const response = await fetch(ENVELOPE_CREATE_ENDPOINT, {
      body: "{",
      headers: { [CONTENT_TYPE_HEADER_NAME]: JSON_CONTENT_TYPE },
      method: "POST",
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body).toMatchObject({ errorCode: ErrorCodes.InvalidJson });
  });
});
