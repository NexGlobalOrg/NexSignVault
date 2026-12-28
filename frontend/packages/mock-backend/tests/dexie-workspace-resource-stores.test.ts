import "fake-indexeddb/auto";

import { randomUUID } from "node:crypto";

import Dexie from "dexie";
import { describe, expect, it } from "vitest";

import type { Contact } from "@nexsignvault/validation/contacts";
import type { Template } from "@nexsignvault/validation/templates";

import { DexieContactStore } from "@/contacts/adapters/persistence/dexie-contact-store.js";
import { DexieTemplateStore } from "@/templates/adapters/persistence/dexie-template-store.js";

/**
 * Required identity fields shared by workspace-persisted test resources.
 *
 * @remarks Both persistence adapters retain and sort these fields.
 *
 */
interface ResourceRecord {
  /**
   * Resource ID scoped to its owning workspace.
   *
   * @remarks The fixture reuses one ID in different workspaces.
   *
   */
  readonly id: string;
  /**
   * Resource display name.
   *
   * @remarks Update assertions exercise the shared name field.
   *
   */
  readonly name: string;
  /**
   * Timestamp used to order collection results.
   *
   * @remarks The stores update this field on successful writes.
   *
   */
  readonly updatedAt: string;
}

/**
 * Persistence contract shared by contact and template IndexedDB adapters.
 *
 * @remarks Resource-specific record validation remains in each adapter.
 *
 * @typeParam Entity - The validated stored record.
 *
 */
interface WorkspaceResourceStore<Entity extends ResourceRecord> {
  /**
   * Lists records in one workspace.
   *
   * @param workspaceId - Owning workspace.
   *
   * @returns Workspace-owned records.
   *
   * @remarks Results must not include records from another workspace.
   *
   */
  list(workspaceId: string): Promise<Entity[]>;
  /**
   * Persists one record in a workspace.
   *
   * @param workspaceId - Owning workspace.
   *
   * @param record - Valid record to persist.
   *
   * @returns Promise resolved after persistence.
   *
   * @remarks IDs may be reused in a different workspace.
   *
   */
  create(workspaceId: string, record: Entity): Promise<void>;
  /**
   * Reads one workspace-scoped record.
   *
   * @param workspaceId - Owning workspace.
   *
   * @param id - Stable record identifier.
   *
   * @returns The record or null when it is absent.
   *
   * @remarks A matching ID in another workspace is treated as absent.
   *
   */
  read(workspaceId: string, id: string): Promise<Entity | null>;
  /**
   * Updates one workspace-scoped record.
   *
   * @param workspaceId - Owning workspace.
   *
   * @param id - Stable record identifier.
   *
   * @param changes - Validated field changes.
   *
   * @returns Updated record or null when it is absent.
   *
   * @remarks The adapter updates the timestamp when persistence succeeds.
   *
   */
  update(
    workspaceId: string,
    id: string,
    changes: Partial<Entity>,
  ): Promise<Entity | null>;
  /**
   * Closes the IndexedDB connection.
   *
   * @returns Nothing.
   *
   * @remarks Closing the connection releases the isolated test database.
   *
   */
  close(): void;
}

/**
 * Workspace used by the persistence contract assertions.
 *
 * @remarks The second workspace verifies isolation for reused resource IDs.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Different workspace used to verify compound-key isolation.
 *
 * @remarks Reads and updates must not cross this boundary.
 *
 */
const OTHER_WORKSPACE_ID = "workspace-b";
/**
 * Older timestamp used to check descending collection order.
 *
 * @remarks ISO strings sort chronologically under lexical comparison.
 *
 */
const OLDER_TIMESTAMP = "2026-01-01T10:00:00.000Z";
/**
 * Newer timestamp used to check descending collection order.
 *
 * @remarks The newer record must appear first in list results.
 *
 */
const NEWER_TIMESTAMP = "2026-02-01T10:00:00.000Z";
/**
 * Stable resource ID used by both entity fixtures.
 *
 * @remarks The same ID is legal in separate workspace keys.
 *
 */
const RESOURCE_ID = "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Stable malformed resource ID used in schema rejection checks.
 *
 * @remarks This is valid as a key but the stored payload is not.
 *
 */
const INVALID_RESOURCE_ID = "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7";

/**
 * Creates a valid contact record for persistence assertions.
 *
 * @param id - Stable contact identifier.
 *
 * @param updatedAt - Contact update timestamp.
 *
 * @returns A contract-valid contact.
 *
 * @remarks The same fixture is used in workspace-isolation assertions.
 *
 */
function createContactRecord(id: string, updatedAt: string): Contact {
  return {
    id,
    name: "Mariana",
    email: "mariana@example.com",
    company: "Acme",
    status: "active",
    createdAt: OLDER_TIMESTAMP,
    updatedAt,
  };
}

/**
 * Creates a valid template record for persistence assertions.
 *
 * @param id - Stable template identifier.
 *
 * @param updatedAt - Template update timestamp.
 *
 * @returns A contract-valid template.
 *
 * @remarks The same fixture is used in workspace-isolation assertions.
 *
 */
function createTemplateRecord(id: string, updatedAt: string): Template {
  return {
    id,
    name: "Agreement",
    description: "Reusable",
    status: "draft",
    createdAt: OLDER_TIMESTAMP,
    updatedAt,
  };
}

/**
 * Verifies workspace isolation, ordering, updates, and malformed stored data.
 *
 * @typeParam Entity - Validated resource stored by the adapter.
 *
 * @param storeFactory - Creates an adapter with an isolated database name.
 *
 * @param createRecord - Builds valid resource values for this feature.
 *
 * @param tableName - IndexedDB table owned by the adapter.
 *
 * @param payloadKey - Property containing the persisted resource payload.
 *
 * @returns A promise that resolves after all persistence assertions pass.
 *
 * @remarks Malformed persisted values must fail instead of disappearing.
 *
 */
async function verifyWorkspaceResourceStore<Entity extends ResourceRecord>(
  storeFactory: (databaseName: string) => WorkspaceResourceStore<Entity>,
  createRecord: (id: string, updatedAt: string) => Entity,
  tableName: string,
  payloadKey: string,
): Promise<void> {
  const databaseName = `resource-store-${randomUUID()}`;
  const store = storeFactory(databaseName);
  try {
    const older = createRecord(RESOURCE_ID, OLDER_TIMESTAMP);
    const newer = createRecord(INVALID_RESOURCE_ID, NEWER_TIMESTAMP);
    await store.create(WORKSPACE_ID, older);
    await store.create(WORKSPACE_ID, newer);
    await store.create(OTHER_WORKSPACE_ID, older);
    await expect(store.list(WORKSPACE_ID)).resolves.toEqual([newer, older]);
    await expect(store.list(OTHER_WORKSPACE_ID)).resolves.toEqual([older]);
    await expect(store.read(WORKSPACE_ID, RESOURCE_ID)).resolves.toEqual(older);
    await expect(
      store.read(OTHER_WORKSPACE_ID, INVALID_RESOURCE_ID),
    ).resolves.toBeNull();
    const unchanged = { ...newer, name: "Unchanged" };
    await expect(
      store.update(OTHER_WORKSPACE_ID, INVALID_RESOURCE_ID, unchanged),
    ).resolves.toBeNull();
    const changes = { ...older, name: "Updated" };
    const updated = await store.update(WORKSPACE_ID, RESOURCE_ID, changes);
    expect(updated).toMatchObject({ id: RESOURCE_ID, name: "Updated" });
    expect(updated?.updatedAt).not.toBe(OLDER_TIMESTAMP);
    await expect(store.update(WORKSPACE_ID, "missing", {})).resolves.toBeNull();
    await expect(store.create(WORKSPACE_ID, older)).rejects.toThrow();
    store.close();
  } finally {
    store.close();
    await Dexie.delete(databaseName);
  }

  const malformedDatabaseName = `resource-store-invalid-${randomUUID()}`;
  const database = new Dexie(malformedDatabaseName);
  database.version(1).stores({
    [tableName]: "&[workspaceId+id],workspaceId",
  });
  await database
    .table<Record<string, unknown>, [string, string]>(tableName)
    .add({
      workspaceId: WORKSPACE_ID,
      id: INVALID_RESOURCE_ID,
      [payloadKey]: {},
    });
  database.close();
  const malformedStore = storeFactory(malformedDatabaseName);
  try {
    await expect(malformedStore.list(WORKSPACE_ID)).rejects.toThrow();
    await expect(
      malformedStore.read(WORKSPACE_ID, INVALID_RESOURCE_ID),
    ).rejects.toThrow();
    await expect(
      malformedStore.update(WORKSPACE_ID, INVALID_RESOURCE_ID, {}),
    ).rejects.toThrow();
  } finally {
    malformedStore.close();
    await Dexie.delete(malformedDatabaseName);
  }
}

describe("workspace resource persistence", () => {
  /**
   *
   * @remarks The contact adapter must apply the shared workspace store contract.
   *
   */
  it("isolates and validates contacts in IndexedDB", async () => {
    await verifyWorkspaceResourceStore(
      (name) => new DexieContactStore(name),
      createContactRecord,
      "contacts",
      "contact",
    );
  });

  /**
   *
   * @remarks The template adapter must apply the shared workspace store contract.
   *
   */
  it("isolates and validates templates in IndexedDB", async () => {
    await verifyWorkspaceResourceStore(
      (name) => new DexieTemplateStore(name),
      createTemplateRecord,
      "templates",
      "template",
    );
  });
});
