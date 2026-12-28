import { afterEach, describe, expect, it, vi } from "vitest";

import { ErrorCodes, envelopeStatuses } from "@nexsignvault/contracts";
import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import { createEnvelopeRepository } from "@/envelopes/adapters/persistence/envelope-repository.js";
import { MemoryEnvelopeStateStore } from "@/envelopes/adapters/persistence/memory-envelope-state-store.js";
import { createProblemResponse } from "@/envelopes/application/controllers/controller-response.js";
import { createEnvelopeController } from "@/envelopes/application/controllers/envelope-controller.js";
import { MockPersistenceError } from "@/envelopes/application/errors/mock-persistence-error.js";
import type { EnvelopeRepository } from "@/envelopes/application/ports/envelope-repository.js";
import {
  listEnvelopesUseCase,
  searchEnvelopesUseCase,
} from "@/envelopes/application/use-cases/envelope-use-cases.js";
import { demoEnvelopeFixtures } from "@/envelopes/data/demo-envelope-fixtures.js";

/**
 * Valid request reused by repository and controller boundary cases.
 *
 * @remarks
 * Its stable email and title satisfy the mock API's create contract.
 *
 */
const request = {
  title: "Test agreement",
  recipientEmail: "test@example.test",
};
/**
 * Valid creation timestamp shared by deterministic repository responses.
 *
 * @remarks
 * Invalid-date coverage supplies a separate value to exercise validation.
 *
 */
const timestamp = "2025-01-08T12:00:00.000Z";
/**
 * Search fixture whose diacritic is omitted from the matching query.
 *
 * @remarks
 * The assertion verifies list-search normalization without changing persisted text.
 *
 */
const ACCENTED_ENVELOPE_TITLE = "Café agreement";
/**
 * Workspace used by isolated repository and controller scenarios.
 *
 * @remarks
 * A separate workspace verifies that persistence operations remain scoped.
 *
 */
const workspaceId = "workspace-a";
/**
 * Secondary workspace used to verify isolation from the primary fixture.
 *
 * @remarks
 * Clearing the primary workspace must not remove this workspace's record.
 *
 */
const OTHER_WORKSPACE_ID = "workspace-b";
/**
 * Stable envelope identifiers used to make ordering assertions explicit.
 *
 * @remarks
 * Named values prevent repeated fixture literals from obscuring expected ties.
 *
 */
const ENVELOPE_IDS = {
  first: "NX-2025-001",
  second: "NX-2025-002",
  third: "NX-2025-003",
  fourth: "NX-2025-004",
  created: "NX-2025-085",
} as const;
/**
 * IDs inserted with identical titles to exercise deterministic tie-breaking.
 *
 * @remarks
 * The repository must sort these values lexically when title and timestamps
 * are otherwise equal.
 *
 */
const EQUAL_TITLE_ENVELOPE_IDS = [
  ENVELOPE_IDS.second,
  ENVELOPE_IDS.first,
] as const;
/**
 * Shared update instant used to force the title-search ranking tie-breaker.
 *
 * @remarks
 * Equal timestamps leave the identifier as the deterministic final ordering.
 *
 */
const TIED_ENVELOPE_UPDATE_TIMESTAMP = "2025-01-02T00:00:00.000Z";
/**
 * Resolves a required demo record without relying on a non-null assertion.
 *
 * @remarks
 * Failing fast makes fixture-index drift explicit instead of hiding it in tests.
 *
 * @param index - Position in the canonical demo fixture collection.
 *
 * @returns The demo envelope at that position.
 *
 * @throws {Error} When the canonical fixture collection is shorter than expected.
 *
 */
function getDemoEnvelopeFixture(index: number): EnvelopeListItem {
  const fixture = demoEnvelopeFixtures[index];
  if (!fixture) {
    throw new Error(`Missing demo envelope fixture at index ${index}.`);
  }
  return fixture;
}

afterEach(() => vi.restoreAllMocks());

describe("in-memory repository behavior", () => {
  it("sends drafts and cancels active envelopes without cross-workspace access", async () => {
    const store = new MemoryEnvelopeStateStore();
    const repository = createEnvelopeRepository(store);
    const draft = await repository.create(workspaceId, request, timestamp);

    const sent = await repository.transition({
      workspaceId,
      envelopeId: draft.id,
      status: envelopeStatuses.awaitingSignature,
      timestamp: "2025-01-08T12:05:00.000Z",
    });
    expect(sent.status).toBe(envelopeStatuses.awaitingSignature);

    const cancelled = await repository.transition({
      workspaceId,
      envelopeId: draft.id,
      status: envelopeStatuses.cancelled,
      timestamp: "2025-01-08T12:10:00.000Z",
    });
    expect(cancelled.status).toBe(envelopeStatuses.cancelled);
    await expect(
      repository.transition({
        workspaceId,
        envelopeId: "NX-2025-999",
        status: envelopeStatuses.awaitingSignature,
        timestamp,
      }),
    ).rejects.toMatchObject({ errorCode: ErrorCodes.EnvelopeNotFound });
  });

  it("creates an uninitialized workspace, and clearWorkspace and clear isolate state", async () => {
    const store = new MemoryEnvelopeStateStore();
    const repository = createEnvelopeRepository(store);
    await expect(repository.findAll(workspaceId)).resolves.toEqual([]);
    const created = await repository.create(workspaceId, request, timestamp);
    expect(created.id).toBe(ENVELOPE_IDS.created);
    await repository.create(OTHER_WORKSPACE_ID, request, timestamp);
    await store.clearWorkspace(workspaceId);
    await expect(repository.findAll(workspaceId)).resolves.toEqual([]);
    await expect(repository.findAll(OTHER_WORKSPACE_ID)).resolves.toHaveLength(
      1,
    );
    await store.clear();
    await expect(store.read(OTHER_WORKSPACE_ID)).resolves.toBeNull();
  });

  it("rejects exhausted sequences and invalid generated records without writing", async () => {
    const store = new MemoryEnvelopeStateStore();
    const repository = createEnvelopeRepository(store);
    const exhausted = {
      schemaVersion: 1 as const,
      initialized: true as const,
      nextSequence: 1000,
      envelopes: [],
    };
    await store.write(workspaceId, exhausted);
    await expect(
      repository.create(workspaceId, request, timestamp),
    ).rejects.toThrow("sequence is exhausted");
    await expect(store.read(workspaceId)).resolves.toEqual(exhausted);
    await store.clear();
    await expect(
      repository.create(workspaceId, request, "not-a-date"),
    ).rejects.toThrow("Created envelope failed validation");
    await expect(store.read(workspaceId)).resolves.toBeNull();
  });
});

describe("controller boundary", () => {
  it("rejects invalid create data and workspace before persistence", async () => {
    const repository = createEnvelopeRepository(new MemoryEnvelopeStateStore());
    const create = vi.spyOn(repository, "create");
    const controller = createEnvelopeController(repository);
    const invalidBody = await controller.create({
      workspaceId,
      isJsonValid: true,
      body: {},
    });
    expect(invalidBody.body).toMatchObject({
      errorCode: ErrorCodes.ValidationFailed,
      errors: expect.any(Array),
    });
    const invalidWorkspace = await controller.create({
      workspaceId: "",
      isJsonValid: true,
      body: request,
    });
    expect(invalidWorkspace.body).toMatchObject({
      errorCode: ErrorCodes.WorkspaceAccessDenied,
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("omits an empty field-error list from problem details", () => {
    expect(
      createProblemResponse(ErrorCodes.ValidationFailed, []).body,
    ).not.toHaveProperty("errors");
  });

  it("maps typed persistence failures but propagates unexpected errors", async () => {
    const repository = createEnvelopeRepository(new MemoryEnvelopeStateStore());
    const controller = createEnvelopeController(repository);
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(repository, "findAll").mockRejectedValue(
      new MockPersistenceError("storage unavailable"),
    );
    const result = await controller.list({ workspaceId, query: {} });
    expect(result).toMatchObject({
      status: 500,
      body: { errorCode: ErrorCodes.InternalServerError },
    });
    expect(log).toHaveBeenCalledOnce();
    const unexpected = new Error("programming error");
    vi.mocked(repository.findAll).mockRejectedValue(unexpected);
    await expect(
      controller.search({ workspaceId, query: { q: "test" } }),
    ).rejects.toBe(unexpected);
  });

  it("rejects malformed repository responses rather than returning them", async () => {
    const repository = createEnvelopeRepository(new MemoryEnvelopeStateStore());
    const invalid = { ...demoEnvelopeFixtures[0], id: "" } as EnvelopeListItem;
    vi.spyOn(repository, "findAll").mockResolvedValue([invalid]);
    vi.spyOn(repository, "create").mockResolvedValue(invalid);
    const controller = createEnvelopeController(
      repository,
      () => new Date(timestamp),
    );
    await expect(controller.list({ workspaceId, query: {} })).rejects.toThrow(
      "invalid envelope collection",
    );
    await expect(
      controller.search({ workspaceId, query: { q: "services" } }),
    ).rejects.toThrow("invalid global search response");
    await expect(
      controller.create({ workspaceId, isJsonValid: true, body: request }),
    ).rejects.toThrow("invalid envelope response");
  });
});

describe("envelope use cases", () => {
  it("filters a specific status and resolves equal titles by id, preserving the workspace summary", async () => {
    const store = new MemoryEnvelopeStateStore();
    const repository = createEnvelopeRepository(store);
    const draft = getDemoEnvelopeFixture(4);
    await repository.initialize(workspaceId, [
      { ...draft, id: EQUAL_TITLE_ENVELOPE_IDS[0], title: "Same" },
      { ...draft, id: EQUAL_TITLE_ENVELOPE_IDS[1], title: "same" },
      getDemoEnvelopeFixture(0),
    ]);
    const result = await listEnvelopesUseCase(repository)({
      workspaceId,
      query: {
        status: ["draft"],
        page: 1,
        pageSize: 10,
        sortBy: "title",
        sortOrder: "asc",
      },
    });
    expect(result.items.map((item) => item.id)).toEqual(
      [...EQUAL_TITLE_ENVELOPE_IDS].sort(),
    );
    expect(result.summary).toMatchObject({ total: 3, draft: 2, inProgress: 1 });
  });

  it("matches list searches without case or accent differences", async () => {
    const base = getDemoEnvelopeFixture(0);
    const repository: EnvelopeRepository = {
      initialize: vi.fn().mockResolvedValue(undefined),
      create: vi.fn(),
      transition: vi.fn(),
      findAll: vi
        .fn()
        .mockResolvedValue([{ ...base, title: ACCENTED_ENVELOPE_TITLE }]),
    };

    const result = await listEnvelopesUseCase(repository)({
      workspaceId,
      query: {
        search: "CAFE",
        status: ["all"],
        page: 1,
        pageSize: 25,
        sortBy: "updatedAt",
        sortOrder: "desc",
      },
    });

    expect(result.items.map((item) => item.title)).toEqual([
      ACCENTED_ENVELOPE_TITLE,
    ]);
  });

  it("ranks accent-insensitive exact, prefix and tied matches deterministically", async () => {
    const base = getDemoEnvelopeFixture(0);
    const items: EnvelopeListItem[] = [
      {
        ...base,
        id: ENVELOPE_IDS.fourth,
        title: "Café",
        updatedAt: "2025-01-01T00:00:00.000Z",
      },
      {
        ...base,
        id: ENVELOPE_IDS.third,
        title: "Cafe",
        updatedAt: TIED_ENVELOPE_UPDATE_TIMESTAMP,
      },
      {
        ...base,
        id: ENVELOPE_IDS.second,
        title: "Café",
        updatedAt: TIED_ENVELOPE_UPDATE_TIMESTAMP,
      },
      {
        ...base,
        id: ENVELOPE_IDS.first,
        title: "Cafeteria",
        updatedAt: "2025-01-03T00:00:00.000Z",
      },
    ];
    const repository: EnvelopeRepository = {
      initialize: vi.fn().mockResolvedValue(undefined),
      create: vi.fn(),
      transition: vi.fn(),
      findAll: vi.fn().mockResolvedValue(items),
    };
    const result = await searchEnvelopesUseCase(repository)({
      workspaceId,
      query: { q: "CAFE", limit: 3 },
    });
    expect(result.items.map((item) => item.id)).toEqual([
      ENVELOPE_IDS.second,
      ENVELOPE_IDS.third,
      ENVELOPE_IDS.fourth,
    ]);
    expect(result).toMatchObject({ total: 4, hasMore: true });
    expect(repository.findAll).toHaveBeenCalledWith(workspaceId);
  });
});
