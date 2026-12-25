import "fake-indexeddb/auto";

import { randomUUID } from "node:crypto";

import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { envelopeListConstraints } from "@nexsignvault/contracts/envelope-list-constraints";
import type { ListEnvelopesQuery } from "@nexsignvault/validation/envelopes";

import { DexieEnvelopeStateStore } from "@/envelopes/adapters/persistence/dexie-envelope-state-store.js";
import { createEnvelopeRepository } from "@/envelopes/adapters/persistence/envelope-repository.js";
import { MemoryEnvelopeStateStore } from "@/envelopes/adapters/persistence/memory-envelope-state-store.js";
import type {
  EnvelopeStateStore,
  EnvelopeWorkspaceState,
} from "@/envelopes/application/ports/envelope-state-store.js";
import { listEnvelopesUseCase } from "@/envelopes/application/use-cases/envelope-use-cases.js";
import {
  additionalDemoEnvelopeFixtures,
  demoEnvelopeFixtures,
} from "@/envelopes/data/demo-envelope-fixtures.js";
import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";

/**
 * Provides an isolated store instance and its cleanup procedure.
 *
 * @remarks
 * Each persistence implementation is exercised through the same repository behavior.
 *
 */
interface StoreHarness {
  /**
   * Persistence implementation exercised by repository contract tests.
   *
   * @remarks
   * The repository receives this dependency through its application port.
   *
   */
  readonly store: EnvelopeStateStore;

  /**
   * Releases resources owned by the persistence implementation.
   *
   * @remarks
   * Memory stores need no cleanup; database stores close and delete their database.
   *
   */
  readonly cleanup: () => Promise<void>;
}

/**
 * Non-demo identifier used to verify workspace-level repository isolation.
 *
 * @remarks
 * Reusing one constant keeps both initialization and lookup on the same key.
 *
 */
const otherWorkspaceId = "other-workspace";

/**
 * Creates one isolated in-memory implementation of the repository contract.
 *
 * @remarks
 * The memory adapter has no external resources to release.
 *
 * @returns A memory store and its no-op cleanup operation.
 *
 */
function createMemoryHarness(): StoreHarness {
  return {
    store: new MemoryEnvelopeStateStore(),
    cleanup: () => Promise.resolve(),
  };
}

/**
 * Creates one isolated IndexedDB implementation of the repository contract.
 *
 * @remarks
 * Its database receives a unique name so parallel test runs do not collide.
 *
 * @returns A Dexie store and cleanup operation for its test database.
 *
 */
function createDexieHarness(): StoreHarness {
  const databaseName = `nexsignvault-repository-contract-${randomUUID()}`;
  const store = new DexieEnvelopeStateStore(undefined, databaseName);

  return {
    store,
    cleanup: async () => {
      store.close();
      await Dexie.delete(databaseName);
    },
  };
}

/**
 * Runs identical repository behavior checks against each persistence adapter.
 *
 * @remarks
 * Each factory supplies the implementation and resource cleanup for one scenario.
 *
 */
const repositoryStoreFactories = [
  { name: "memory", create: createMemoryHarness },
  { name: "Dexie", create: createDexieHarness },
];

describe.each(repositoryStoreFactories)(
  "envelope repository contract with $name persistence",
  ({ create }) => {
    let harness: StoreHarness;
    let repository: ReturnType<typeof createEnvelopeRepository>;

    beforeEach(async () => {
      harness = create();
      repository = createEnvelopeRepository(harness.store);
      await repository.initialize(
        mockEnvelopeConstants.demoWorkspaceId,
        demoEnvelopeFixtures,
        additionalDemoEnvelopeFixtures,
      );
    });

    afterEach(async () => {
      await harness.cleanup();
    });

    it("seeds once and keeps records isolated by workspace", async () => {
      await repository.initialize(mockEnvelopeConstants.demoWorkspaceId, []);
      await repository.initialize(otherWorkspaceId, []);

      await expect(
        repository.findAll(mockEnvelopeConstants.demoWorkspaceId),
      ).resolves.toHaveLength(demoEnvelopeFixtures.length);
      await expect(repository.findAll(otherWorkspaceId)).resolves.toEqual([]);
    });

    it("serves all deterministic seed records across default-sized pages", async () => {
      const query = {
        search: "",
        status: ["all"],
        page: 1,
        pageSize: envelopeListConstraints.defaultPageSize,
        sortBy: "updatedAt",
        sortOrder: "desc",
      } satisfies ListEnvelopesQuery;
      const listEnvelopes = listEnvelopesUseCase(repository);
      const firstPage = await listEnvelopes({
        workspaceId: mockEnvelopeConstants.demoWorkspaceId,
        query,
      });
      const secondPage = await listEnvelopes({
        workspaceId: mockEnvelopeConstants.demoWorkspaceId,
        query: { ...query, page: 2 },
      });

      expect(firstPage.totalItems).toBe(demoEnvelopeFixtures.length);
      expect(firstPage.totalPages).toBe(2);
      expect(firstPage.items).toHaveLength(
        envelopeListConstraints.defaultPageSize,
      );
      expect(secondPage.page).toBe(2);
      expect(firstPage.items.length + secondPage.items.length).toBe(
        demoEnvelopeFixtures.length,
      );
    });

    it("adds legacy pagination fixtures once without replacing workspace records", async () => {
      const reservedFixture = additionalDemoEnvelopeFixtures[0];

      if (!reservedFixture) {
        throw new Error("Missing reserved pagination fixture.");
      }

      const originalFixture = demoEnvelopeFixtures[0];

      if (!originalFixture) {
        throw new Error("Missing original demo fixture.");
      }

      const existingUserRecord = {
        ...originalFixture,
        id: reservedFixture.id,
        title: "Workspace-owned agreement",
      };

      const legacyState: EnvelopeWorkspaceState = {
        schemaVersion: 1,
        initialized: true,
        nextSequence: mockEnvelopeConstants.firstSequence,
        envelopes: [existingUserRecord],
      };
      await harness.store.write(otherWorkspaceId, legacyState);
      await repository.initialize(
        otherWorkspaceId,
        demoEnvelopeFixtures,
        additionalDemoEnvelopeFixtures,
      );

      const upgradedState = await harness.store.read(otherWorkspaceId);

      if (!upgradedState) {
        throw new Error("Expected the legacy workspace to remain persisted.");
      }

      expect(upgradedState.envelopes).toHaveLength(
        additionalDemoEnvelopeFixtures.length,
      );
      expect(upgradedState.envelopes).toContainEqual(existingUserRecord);
      expect(upgradedState.nextSequence).toBe(
        mockEnvelopeConstants.firstSequence,
      );

      const fixtureToDelete = additionalDemoEnvelopeFixtures[1];

      if (!fixtureToDelete) {
        throw new Error("Missing second pagination fixture.");
      }

      await harness.store.write(otherWorkspaceId, {
        ...upgradedState,
        envelopes: upgradedState.envelopes.filter(
          ({ id }) => id !== fixtureToDelete.id,
        ),
      });
      await repository.initialize(
        otherWorkspaceId,
        demoEnvelopeFixtures,
        additionalDemoEnvelopeFixtures,
      );

      const reinitializedRecords = await repository.findAll(otherWorkspaceId);
      expect(reinitializedRecords).toHaveLength(
        additionalDemoEnvelopeFixtures.length -
          mockEnvelopeConstants.sequenceIncrement,
      );
      expect(reinitializedRecords).not.toContainEqual(fixtureToDelete);
    });

    it("creates sequential identifiers and persists the new record", async () => {
      const request = {
        title: "Repository contract agreement",
        recipientEmail: "contract@example.test",
      };
      const timestamp = "2025-01-08T12:00:00.000Z";
      const createdEnvelope = await repository.create(
        mockEnvelopeConstants.demoWorkspaceId,
        request,
        timestamp,
      );

      await expect(
        repository.findAll(mockEnvelopeConstants.demoWorkspaceId),
      ).resolves.toEqual(
        expect.arrayContaining([expect.objectContaining(createdEnvelope)]),
      );
      expect(createdEnvelope.id).toBe("NX-2025-085");
    });
  },
);
