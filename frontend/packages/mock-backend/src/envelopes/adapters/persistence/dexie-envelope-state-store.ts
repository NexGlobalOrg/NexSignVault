import dexie, { type Table } from "dexie";

import {
  getLegacyEnvelopeStorageKey,
  parseEnvelopeWorkspaceState,
} from "@/envelopes/adapters/persistence/envelope-state-persistence-schema.js";
import { MockPersistenceError } from "@/envelopes/application/errors/mock-persistence-error.js";
import type {
  EnvelopeStateStore,
  EnvelopeWorkspaceState,
} from "@/envelopes/application/ports/envelope-state-store.js";

/**
 * Default database name used by the browser mock backend.
 *
 * @remarks
 * Tests provide unique names to prevent state from leaking between cases.
 *
 */
const defaultDatabaseName = "nexsignvault-mock-envelopes";
/**
 * Previous database name retained only for one-time persisted-state migration.
 *
 * @remarks
 * Existing workspaces are copied before this database is deleted.
 *
 */
const legacyDatabaseName = "nexdoc-mock-envelopes";
/**
 * Persisted record field containing a workspace's versioned envelope state.
 *
 * @remarks
 * This field name is shared by record-shape validation and payload parsing.
 *
 */
const persistedStateProperty = "state";
/**
 * Error detail shared by malformed IndexedDB workspace record checks.
 *
 * @remarks
 * Both object-shape and required-field failures use the same public error.
 *
 */
const invalidWorkspaceRecordMessage =
  "Stored mock envelope state has an invalid workspace record.";

/**
 * Initial IndexedDB schema version for persisted mock workspaces.
 *
 * @remarks
 * Future schema changes must add explicit Dexie version upgrades.
 *
 */
const initialDatabaseVersion = 1;

/**
 * Narrows unknown persisted values to non-array records.
 *
 * @remarks
 * IndexedDB values are validated before their fields are read.
 *
 * @param value - Persisted value to inspect.
 *
 * @returns Whether the value is a non-null, non-array object.
 *
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  const isObject = typeof value === "object";
  const hasValue = value !== null;
  const isNotArray = !Array.isArray(value);
  return isObject && hasValue && isNotArray;
}

/**
 * Selects the former database only for the browser's canonical target database.
 *
 * @remarks
 * Isolated test databases must never import real browser state.
 *
 * @param databaseName - Target IndexedDB name selected by the caller.
 *
 * @returns The previous database name, or undefined for isolated targets.
 *
 */
function getPreviousDatabaseName(databaseName: string): string | undefined {
  const isDefaultDatabase = databaseName === defaultDatabaseName;
  return isDefaultDatabase ? legacyDatabaseName : undefined;
}

/**
 * IndexedDB record for one workspace's mock state.
 *
 * @remarks
 * The workspace identifier is the table's primary key.
 *
 */
interface WorkspaceRecord {
  /**
   * Stable identifier used as the IndexedDB primary key.
   *
   * @remarks
   * It prevents state from being shared between workspaces.
   *
   */
  readonly workspaceId: string;

  /**
   * Versioned state owned by the selected workspace.
   *
   * @remarks
   * Values are validated when they cross the persistence boundary.
   *
   */
  readonly state: EnvelopeWorkspaceState;
}

/**
 * IndexedDB database dedicated to the browser mock backend.
 *
 * @remarks
 * The workspace table is keyed by its stable workspace identifier.
 *
 */
class EnvelopeStateDatabase extends dexie {
  /**
   * Workspace records keyed by their stable workspace identifier.
   *
   * @remarks
   * Dexie performs reads and writes through this typed table.
   *
   */
  readonly workspaces: Table<WorkspaceRecord, string>;

  /**
   * Opens the versioned database schema.
   *
   * @remarks
   * The current schema stores one independently keyed record per workspace.
   *
   * @param databaseName - Name isolated to this mock-backend installation.
   *
   * @returns The workspace table is bound to the initial schema.
   *
   */
  constructor(databaseName: string) {
    super(databaseName);
    this.version(initialDatabaseVersion).stores({
      workspaces: "&workspaceId",
    });
    this.workspaces = this.table("workspaces");
  }
}

/**
 * Persists mock envelope state in IndexedDB and migrates legacy local storage.
 *
 * @remarks
 * Legacy data is removed only after a validated copy has committed to IndexedDB.
 * A caller may provide a unique database name to isolate persistence tests.
 *
 */
export class DexieEnvelopeStateStore implements EnvelopeStateStore {
  /**
   * IndexedDB connection used by the state adapter.
   *
   * @remarks
   * The connection is created per adapter instance and can be closed explicitly.
   *
   */
  private readonly database: EnvelopeStateDatabase;

  /**
   * Creates the versioned IndexedDB adapter.
   *
   * @remarks
   * The optional storage argument is used only when migrating old browser data.
   *
   * @param legacyStorage - Optional browser storage used only for one-time migration.
   *
   * @param databaseName - IndexedDB name; defaults to the mock backend database.
   *
   * @param previousDatabaseName - Optional old database to migrate into this store.
   *
   * @returns The adapter is bound to the selected IndexedDB database.
   *
   */
  constructor(
    private readonly legacyStorage?: Storage,
    databaseName = defaultDatabaseName,
    private readonly previousDatabaseName = getPreviousDatabaseName(
      databaseName,
    ),
  ) {
    this.database = new EnvelopeStateDatabase(databaseName);
  }

  /**
   * Reads one workspace and migrates its former local-storage record if needed.
   *
   * @remarks
   * Existing IndexedDB state takes precedence over a legacy local-storage value.
   *
   * @param workspaceId - Stable identifier for the workspace being read.
   *
   * @returns Validated state, or `null` when the workspace has not been seeded.
   *
   * @throws {MockPersistenceError} If persistence or stored data is invalid.
   *
   */
  async read(workspaceId: string): Promise<EnvelopeWorkspaceState | null> {
    try {
      await this.migrateLegacyDatabase();
      const record = await this.database.workspaces.get(workspaceId);
      const isRecordPresent = record !== undefined;

      if (isRecordPresent) {
        return this.parseRecord(record, workspaceId);
      }

      return await this.migrateLegacyState(workspaceId);
    } catch (error) {
      const isPersistenceError = error instanceof MockPersistenceError;

      if (isPersistenceError) {
        throw error;
      }

      throw new MockPersistenceError(
        "Unable to read mock envelope state from IndexedDB.",
        { cause: error },
      );
    }
  }

  /**
   * Atomically replaces one workspace's complete state.
   *
   * @remarks
   * The write is scoped by the workspace primary key and validates its payload.
   *
   * @param workspaceId - Stable identifier for the workspace being written.
   *
   * @param state - Complete versioned state to persist.
   *
   * @returns A promise that resolves after the IndexedDB transaction commits.
   *
   * @throws {MockPersistenceError} If validation or the database write fails.
   *
   */
  async write(
    workspaceId: string,
    state: EnvelopeWorkspaceState,
  ): Promise<void> {
    const validatedState = parseEnvelopeWorkspaceState(state);

    try {
      await this.migrateLegacyDatabase();
      await this.database.workspaces.put({
        workspaceId,
        state: validatedState,
      });
    } catch (error) {
      const isPersistenceError = error instanceof MockPersistenceError;

      if (isPersistenceError) {
        throw error;
      }

      throw new MockPersistenceError(
        "Unable to write mock envelope state to IndexedDB.",
        { cause: error },
      );
    }
  }

  /**
   * Closes the database connection for lifecycle cleanup.
   *
   * @remarks
   * The browser keeps the connection open for the mock backend's lifetime.
   *
   * @returns The IndexedDB connection is closed.
   *
   */
  close(): void {
    this.database.close();
  }

  /**
   * Validates a database record and confirms that its key matches the request.
   *
   * @remarks
   * Workspace mismatches are rejected before state is returned to the caller.
   *
   * @param record - Record returned by IndexedDB.
   *
   * @param workspaceId - Workspace identifier requested by the caller.
   *
   * @returns The validated workspace state.
   *
   * @throws {MockPersistenceError} If the record is malformed or mis-keyed.
   *
   */
  private parseRecord(
    record: unknown,
    workspaceId: string,
  ): EnvelopeWorkspaceState {
    const isObjectRecord = isRecord(record);

    if (!isObjectRecord) {
      throw new MockPersistenceError(invalidWorkspaceRecordMessage);
    }

    const recordWorkspaceId = record["workspaceId"];
    const hasValidRecord =
      typeof recordWorkspaceId === "string" && persistedStateProperty in record;

    if (!hasValidRecord) {
      throw new MockPersistenceError(invalidWorkspaceRecordMessage);
    }

    const isWorkspaceMatch = recordWorkspaceId === workspaceId;

    if (!isWorkspaceMatch) {
      throw new MockPersistenceError(
        "Stored mock envelope state has an unexpected workspace identifier.",
      );
    }

    return parseEnvelopeWorkspaceState(record[persistedStateProperty]);
  }

  /**
   * Copies all workspaces from the previous database before removing it.
   *
   * @remarks
   * Existing target records win, and the source database is deleted only after
   * every validated workspace has committed in one IndexedDB transaction.
   *
   * @returns A promise that resolves after migration or when no source exists.
   *
   * @throws {MockPersistenceError} If reading, validating, copying, or cleanup fails.
   *
   */
  private async migrateLegacyDatabase(): Promise<void> {
    const sourceDatabaseName = this.previousDatabaseName;
    const hasPreviousDatabase =
      sourceDatabaseName !== undefined &&
      sourceDatabaseName !== this.database.name;

    if (!hasPreviousDatabase) {
      return;
    }

    try {
      const sourceDatabaseExists = await dexie.exists(sourceDatabaseName);

      if (!sourceDatabaseExists) {
        return;
      }

      const legacyRecords = await this.readLegacyDatabase(sourceDatabaseName);
      const migratedRecords = this.validateLegacyRecords(legacyRecords);
      await this.copyLegacyRecords(migratedRecords);
      await dexie.delete(sourceDatabaseName);
    } catch (error) {
      const isPersistenceError = error instanceof MockPersistenceError;

      if (isPersistenceError) {
        throw error;
      }

      throw new MockPersistenceError(
        "Unable to migrate the previous mock envelope database.",
        { cause: error },
      );
    }
  }

  /**
   * Reads all workspace rows and closes the former database connection.
   *
   * @remarks
   * Validation and target writes happen only after the source connection closes.
   *
   * @param sourceDatabaseName - Previous IndexedDB name.
   *
   * @returns All records found in the previous database.
   *
   */
  private async readLegacyDatabase(
    sourceDatabaseName: string,
  ): Promise<WorkspaceRecord[]> {
    const sourceDatabase = new EnvelopeStateDatabase(sourceDatabaseName);

    try {
      return await sourceDatabase.workspaces.toArray();
    } finally {
      sourceDatabase.close();
    }
  }

  /**
   * Validates every previous record before starting the target transaction.
   *
   * @remarks
   * A malformed workspace prevents any partial copy from being committed.
   *
   * @param legacyRecords - Untrusted records loaded from the previous database.
   *
   * @returns Fully validated records ready for the atomic copy.
   *
   * @throws {MockPersistenceError} If a previous workspace record is malformed.
   *
   */
  private validateLegacyRecords(
    legacyRecords: readonly WorkspaceRecord[],
  ): WorkspaceRecord[] {
    return legacyRecords.map((record) => {
      const workspaceId = record.workspaceId;
      const isWorkspaceIdValid =
        typeof workspaceId === "string" && workspaceId.length > 0;

      if (!isWorkspaceIdValid) {
        throw new MockPersistenceError(
          "Legacy mock envelope database contains an invalid workspace record.",
        );
      }

      return {
        workspaceId,
        state: this.parseRecord(record, workspaceId),
      };
    });
  }

  /**
   * Writes migrated records atomically without replacing valid target state.
   *
   * @remarks
   * IndexedDB rolls back the complete transaction if an existing record is invalid.
   *
   * @param records - Validated records loaded from the previous database.
   *
   * @returns A promise that resolves after every record is committed.
   *
   */
  private async copyLegacyRecords(
    records: readonly WorkspaceRecord[],
  ): Promise<void> {
    await this.database.transaction(
      "rw",
      this.database.workspaces,
      async () => {
        for (const record of records) {
          const existingRecord = await this.database.workspaces.get(
            record.workspaceId,
          );
          const isRecordPresent = existingRecord !== undefined;

          if (isRecordPresent) {
            this.parseRecord(existingRecord, record.workspaceId);
            continue;
          }

          await this.database.workspaces.put(record);
        }
      },
    );
  }

  /**
   * Copies legacy local-storage data into IndexedDB without discarding it early.
   *
   * @remarks
   * The old key is removed only after the IndexedDB transaction commits.
   *
   * @param workspaceId - Stable identifier for the workspace being migrated.
   *
   * @returns Migrated state, or `null` when no legacy value exists.
   *
   * @throws {MockPersistenceError} If reading, parsing, copying, or cleanup fails.
   *
   */
  private async migrateLegacyState(
    workspaceId: string,
  ): Promise<EnvelopeWorkspaceState | null> {
    const legacyState = this.readLegacyState(workspaceId);
    const hasLegacyState = legacyState !== null;

    if (!hasLegacyState) {
      return null;
    }

    const migratedState = await this.database.transaction(
      "rw",
      this.database.workspaces,
      async () => {
        const existingRecord = await this.database.workspaces.get(workspaceId);
        const isRecordPresent = existingRecord !== undefined;

        if (isRecordPresent) {
          return this.parseRecord(existingRecord, workspaceId);
        }

        await this.database.workspaces.put({ workspaceId, state: legacyState });
        return legacyState;
      },
    );
    this.removeLegacyState(workspaceId);
    return migratedState;
  }

  /**
   * Reads and validates the previous local-storage representation.
   *
   * @remarks
   * Missing legacy data remains distinct from malformed or inaccessible data.
   *
   * @param workspaceId - Stable identifier for the workspace being migrated.
   *
   * @returns Validated legacy state, or `null` when the key is absent.
   *
   * @throws {MockPersistenceError} If storage access, JSON parsing, or validation fails.
   *
   */
  private readLegacyState(workspaceId: string): EnvelopeWorkspaceState | null {
    const hasLegacyStorage = this.legacyStorage !== undefined;

    if (!hasLegacyStorage) {
      return null;
    }

    const legacyKey = getLegacyEnvelopeStorageKey(workspaceId);
    let serializedState: string;

    try {
      const storedValue = this.legacyStorage.getItem(legacyKey);

      switch (storedValue) {
        case null: {
          return null;
        }
        default: {
          serializedState = storedValue;
        }
      }
    } catch (error) {
      throw new MockPersistenceError(
        "Unable to read legacy mock envelope state.",
        { cause: error },
      );
    }

    let parsedState: unknown;

    try {
      parsedState = JSON.parse(serializedState);
    } catch (error) {
      throw new MockPersistenceError(
        "Legacy mock envelope state is not valid JSON.",
        { cause: error },
      );
    }

    return parseEnvelopeWorkspaceState(parsedState);
  }

  /**
   * Removes the legacy copy only after its IndexedDB replacement is committed.
   *
   * @remarks
   * Cleanup failure is explicit; the committed IndexedDB copy remains available.
   *
   * @param workspaceId - Stable identifier for the workspace being migrated.
   *
   * @returns The migrated legacy key is removed.
   *
   * @throws {MockPersistenceError} If legacy storage rejects cleanup.
   *
   */
  private removeLegacyState(workspaceId: string): void {
    const hasLegacyStorage = this.legacyStorage !== undefined;

    if (!hasLegacyStorage) {
      return;
    }

    try {
      this.legacyStorage.removeItem(getLegacyEnvelopeStorageKey(workspaceId));
    } catch (error) {
      throw new MockPersistenceError(
        "Unable to remove migrated mock envelope state.",
        { cause: error },
      );
    }
  }
}
