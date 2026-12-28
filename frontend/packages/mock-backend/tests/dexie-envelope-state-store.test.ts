import "fake-indexeddb/auto";

import { randomUUID } from "node:crypto";

import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";

import { DexieEnvelopeStateStore } from "@/envelopes/adapters/persistence/dexie-envelope-state-store.js";
import { getLegacyEnvelopeStorageKey } from "@/envelopes/adapters/persistence/envelope-state-persistence-schema.js";
import { MockPersistenceError } from "@/envelopes/application/errors/mock-persistence-error.js";
import type { EnvelopeWorkspaceState } from "@/envelopes/application/ports/envelope-state-store.js";

/**
 * Prefix shared by uniquely named mock databases created by this test file.
 *
 * @remarks
 * A fresh UUID suffix keeps each test's database isolated.
 *
 */
const testDatabasePrefix = "nexsignvault-mock-state-test";
/**
 * Browser database names used by the production adapter's default migration.
 *
 * @remarks
 * These fixed names verify the constructor's production migration defaults.
 *
 */
const defaultDatabaseName = "nexsignvault-mock-envelopes";
/**
 * Former browser database name used by one-time IndexedDB migration.
 *
 * @remarks
 * The legacy fixture is deleted only after a successful copy.
 *
 */
const previousDatabaseName = "nexdoc-mock-envelopes";

/**
 * Name and schema shared by isolated workspace-table fixtures.
 *
 * @remarks
 * Both the old and current databases use the same primary-key contract.
 *
 */
const workspaceTableName = "workspaces";
/**
 * Dexie schema for the single workspace table used in migration fixtures.
 *
 * @remarks
 * Workspace identifiers remain the primary key in both database versions.
 *
 */
const workspaceTableSchema = {
  [workspaceTableName]: "&workspaceId",
};

/**
 * Record type used to seed and inspect previous database fixtures.
 *
 * @remarks
 * State is unknown because migration tests also seed invalid persisted values.
 *
 */
interface TestWorkspaceRecord {
  /**
   * Primary key selected by the workspace table schema.
   *
   * @remarks
   * Each fixture uses an isolated workspace identifier.
   *
   */
  readonly workspaceId: string;

  /**
   * Persisted state before the adapter validates it.
   *
   * @remarks
   * Unknown values allow tests to exercise corruption handling.
   *
   */
  readonly state: unknown;
}

/**
 * First valid sequence value used in the empty state fixture.
 *
 * @remarks
 * The chosen value satisfies the persisted schema's lower bound.
 *
 */
const firstEnvelopeSequence = 85;

/**
 * Workspace identifiers used to prove state remains isolated.
 *
 * @remarks
 * Separate named keys make the persistence assertions explicit.
 *
 */
const firstWorkspaceId = "workspace-a";

/**
 * Second workspace identifier used by the isolation scenario.
 *
 * @remarks
 * Its different state verifies that records do not overwrite each other.
 *
 */
const secondWorkspaceId = "workspace-b";

/**
 * Valid empty workspace state used by adapter behavior scenarios.
 *
 * @remarks
 * Its empty envelope list isolates adapter persistence behavior from fixtures.
 *
 */
const emptyWorkspaceState: EnvelopeWorkspaceState = {
  schemaVersion: 1,
  initialized: true,
  demoFixturesVersion: 0,
  nextSequence: firstEnvelopeSequence,
  envelopes: [],
};

/**
 * Tracks database resources so each test closes and deletes its own storage.
 *
 * @remarks
 * Resources are removed after every test to prevent IndexedDB leakage.
 *
 */
const databaseResources: {
  /**
   * Database name passed to the store and removed during cleanup.
   *
   * @remarks
   * Multiple adapters can share this name within a single persistence scenario.
   *
   */
  readonly databaseName: string;

  /**
   * Adapter whose open connection must be closed before deleting the database.
   *
   * @remarks
   * The store is retained until the `afterEach` cleanup completes.
   *
   */
  readonly store: DexieEnvelopeStateStore;
}[] = [];

/**
 * Additional source and inspection databases removed after each test.
 *
 * @remarks
 * These names cover migration fixtures not owned by a state-store instance.
 *
 */
const auxiliaryDatabaseNames = new Set<string>();

/**
 * Creates a unique test database and registers its cleanup resource.
 *
 * @remarks
 * A caller may supply a name to reopen the same database in a test.
 *
 * @param legacyStorage - Optional storage fixture for migration scenarios.
 *
 * @param databaseName - Optional name used when reopening the same database.
 *
 * @param previousDatabaseName - Optional old database to migrate into this store.
 *
 * @returns A fresh Dexie-backed state store.
 *
 */
function createTestStore(
  legacyStorage?: Storage,
  databaseName = `${testDatabasePrefix}-${randomUUID()}`,
  previousDatabaseName?: string,
): DexieEnvelopeStateStore {
  const store = new DexieEnvelopeStateStore(
    legacyStorage,
    databaseName,
    previousDatabaseName,
  );
  databaseResources.push({ databaseName, store });
  return store;
}

/**
 * Seeds a database with records using the previous mock backend schema.
 *
 * @remarks
 * The helper closes its connection before the state store opens the database.
 *
 * @param databaseName - Isolated database name used by one migration test.
 *
 * @param records - Workspace records written to the previous database.
 *
 * @returns A promise that resolves after all records are stored.
 *
 */
async function seedDatabase(
  databaseName: string,
  records: readonly TestWorkspaceRecord[],
): Promise<void> {
  const database = new Dexie(databaseName);
  database.version(1).stores(workspaceTableSchema);
  auxiliaryDatabaseNames.add(databaseName);

  try {
    await database
      .table<TestWorkspaceRecord, string>(workspaceTableName)
      .bulkPut(records);
  } finally {
    database.close();
  }
}

/**
 * Creates a Storage-compatible map for testing the legacy migration.
 *
 * @remarks
 * The adapter exposes browser storage methods without using global local storage.
 *
 * @param values - Initial key-value pairs to expose to the adapter.
 *
 * @returns A browser Storage implementation backed by an isolated map.
 *
 */
function createMemoryStorage(values = new Map<string, string>()): Storage {
  return {
    get length(): number {
      return values.size;
    },
    clear(): void {
      values.clear();
    },
    getItem(key: string): string | null {
      return values.get(key) ?? null;
    },
    key(index: number): string | null {
      return Array.from(values.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      values.delete(key);
    },
    setItem(key: string, value: string): void {
      values.set(key, value);
    },
  };
}

afterEach(async () => {
  const databaseNames = new Set(
    databaseResources.map(({ databaseName }) => databaseName),
  );
  for (const databaseName of auxiliaryDatabaseNames) {
    databaseNames.add(databaseName);
  }
  for (const { store } of databaseResources) {
    store.close();
  }
  await Promise.all(
    Array.from(databaseNames, (databaseName) => Dexie.delete(databaseName)),
  );
  databaseResources.length = 0;
  auxiliaryDatabaseNames.clear();
});

describe("DexieEnvelopeStateStore", () => {
  it("persists workspace state independently across store instances", async () => {
    const databaseName = `${testDatabasePrefix}-${randomUUID()}`;
    const firstStore = createTestStore(undefined, databaseName);

    await firstStore.write(firstWorkspaceId, emptyWorkspaceState);
    await firstStore.write(secondWorkspaceId, {
      ...emptyWorkspaceState,
      nextSequence: 90,
    });
    firstStore.close();

    const reopenedStore = createTestStore(undefined, databaseName);

    await expect(reopenedStore.read(firstWorkspaceId)).resolves.toEqual(
      emptyWorkspaceState,
    );
    await expect(reopenedStore.read(secondWorkspaceId)).resolves.toMatchObject({
      nextSequence: 90,
    });
    await expect(reopenedStore.read("workspace-c")).resolves.toBeNull();
  });

  it("migrates legacy data and removes it after the IndexedDB write", async () => {
    const workspaceId = "legacy-workspace";
    const legacyKey = getLegacyEnvelopeStorageKey(workspaceId);
    const storage = createMemoryStorage(
      new Map([[legacyKey, JSON.stringify(emptyWorkspaceState)]]),
    );
    const store = createTestStore(storage);

    await expect(store.read(workspaceId)).resolves.toEqual(emptyWorkspaceState);
    expect(storage.getItem(legacyKey)).toBeNull();
    await expect(store.read(workspaceId)).resolves.toEqual(emptyWorkspaceState);
  });

  it("migrates every workspace and preserves state already in the new database", async () => {
    const sourceDatabaseName = `${testDatabasePrefix}-legacy-${randomUUID()}`;
    const targetDatabaseName = `${testDatabasePrefix}-target-${randomUUID()}`;
    const newerWorkspaceState = {
      ...emptyWorkspaceState,
      nextSequence: 95,
    };

    await seedDatabase(sourceDatabaseName, [
      { workspaceId: firstWorkspaceId, state: emptyWorkspaceState },
      {
        workspaceId: secondWorkspaceId,
        state: { ...emptyWorkspaceState, nextSequence: 90 },
      },
    ]);
    await seedDatabase(targetDatabaseName, [
      { workspaceId: firstWorkspaceId, state: newerWorkspaceState },
    ]);

    const store = createTestStore(
      undefined,
      targetDatabaseName,
      sourceDatabaseName,
    );

    await expect(store.read(firstWorkspaceId)).resolves.toEqual(
      newerWorkspaceState,
    );
    await expect(store.read(secondWorkspaceId)).resolves.toMatchObject({
      nextSequence: 90,
    });
    await expect(Dexie.exists(sourceDatabaseName)).resolves.toBe(false);
  });

  it("uses the previous database name for the default browser store", async () => {
    await seedDatabase(previousDatabaseName, [
      { workspaceId: firstWorkspaceId, state: emptyWorkspaceState },
    ]);

    const store = new DexieEnvelopeStateStore();
    databaseResources.push({ databaseName: defaultDatabaseName, store });

    await expect(store.read(firstWorkspaceId)).resolves.toEqual(
      emptyWorkspaceState,
    );
    await expect(Dexie.exists(previousDatabaseName)).resolves.toBe(false);
  });

  it("keeps the previous database when the atomic copy fails", async () => {
    const sourceDatabaseName = `${testDatabasePrefix}-legacy-${randomUUID()}`;
    const targetDatabaseName = `${testDatabasePrefix}-target-${randomUUID()}`;

    await seedDatabase(sourceDatabaseName, [
      { workspaceId: firstWorkspaceId, state: emptyWorkspaceState },
      {
        workspaceId: secondWorkspaceId,
        state: { ...emptyWorkspaceState, nextSequence: 90 },
      },
    ]);
    await seedDatabase(targetDatabaseName, [
      { workspaceId: secondWorkspaceId, state: { invalid: true } },
    ]);

    const store = createTestStore(
      undefined,
      targetDatabaseName,
      sourceDatabaseName,
    );

    await expect(store.read(firstWorkspaceId)).rejects.toBeInstanceOf(
      MockPersistenceError,
    );
    await expect(Dexie.exists(sourceDatabaseName)).resolves.toBe(true);

    const targetDatabase = new Dexie(targetDatabaseName);
    targetDatabase.version(1).stores(workspaceTableSchema);

    try {
      await expect(
        targetDatabase
          .table<TestWorkspaceRecord, string>(workspaceTableName)
          .get(firstWorkspaceId),
      ).resolves.toBeUndefined();
    } finally {
      targetDatabase.close();
    }
  });

  it("preserves malformed legacy data and surfaces a typed error", async () => {
    const workspaceId = "corrupt-workspace";
    const legacyKey = getLegacyEnvelopeStorageKey(workspaceId);
    const storage = createMemoryStorage(new Map([[legacyKey, "{"]]));
    const store = createTestStore(storage);

    await expect(store.read(workspaceId)).rejects.toBeInstanceOf(
      MockPersistenceError,
    );
    expect(storage.getItem(legacyKey)).toBe("{");
    await expect(store.read(workspaceId)).rejects.toThrow(
      "Legacy mock envelope state is not valid JSON.",
    );
  });

  it("rejects state that does not match the persisted schema", async () => {
    const store = createTestStore();
    const invalidState = {
      ...emptyWorkspaceState,
      nextSequence: 1,
    };

    await expect(
      store.write("invalid-workspace", invalidState),
    ).rejects.toBeInstanceOf(MockPersistenceError);
  });
});
