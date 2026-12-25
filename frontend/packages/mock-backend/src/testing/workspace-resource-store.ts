/**
 * Minimum shape required by the map-backed workspace fixture.
 *
 * @remarks Resource IDs are unique inside each workspace map.
 *
 */
interface WorkspaceTestRecord {
  /**
   * Resource identifier used as the workspace-local map key.
   *
   * @remarks Controllers supply this value during creation.
   *
   */
  readonly id: string;
  /**
   * Last update timestamp retained by the fixture.
   *
   * @remarks Tests provide deterministic timestamps.
   *
   */
  readonly updatedAt: string;
}

/**
 * Creates workspace-isolated in-memory resource persistence for unit tests.
 *
 * @remarks The fixture models the store contract without browser persistence.
 *
 * @typeParam Entity - Record containing a stable ID and update timestamp.
 *
 * @param updatedAt - Timestamp written by every fixture update.
 *
 * @returns Map-backed list, create, read, and update operations.
 *
 */
export function createWorkspaceResourceStore<
  Entity extends WorkspaceTestRecord,
>(updatedAt: string) {
  const records = new Map<string, Entity>();
  return {
    list: createListOperation(records),
    create: createCreateOperation(records),
    read: createReadOperation(records),
    update: createUpdateOperation(records, updatedAt),
  };
}

/**
 * Creates the workspace-scoped key used by the in-memory resource fixture.
 *
 * @remarks A delimiter separates workspace and record identifiers.
 *
 * @param workspaceId - Workspace owning the record.
 *
 * @param id - Stable record identifier within the workspace.
 *
 * @returns The unique map key.
 *
 */
function getRecordKey(workspaceId: string, id: string): string {
  return `${workspaceId}:${id}`;
}

/**
 * Builds a fixture list operation for a workspace resource map.
 *
 * @remarks Each list response includes records from only its requested scope.
 *
 * @typeParam Entity - Resource stored by the fixture.
 *
 * @param records - Backing map containing all fixture resources.
 *
 * @returns A list operation that filters by workspace key.
 *
 */
function createListOperation<Entity extends WorkspaceTestRecord>(
  records: Map<string, Entity>,
) {
  /**
   * Lists only resources stored for the requested workspace.
   *
   * @remarks The fixture does not reveal neighboring workspace records.
   *
   * @param workspaceId - Workspace whose fixture records are requested.
   *
   * @returns The workspace resource collection.
   *
   */
  function list(workspaceId: string): Promise<Entity[]> {
    const workspacePrefix = `${workspaceId}:`;
    const workspaceRecords = [...records.entries()]
      .filter(([key]) => key.startsWith(workspacePrefix))
      .map(([, item]) => item);
    return Promise.resolve(workspaceRecords);
  }
  return list;
}

/**
 * Builds a fixture create operation for a workspace resource map.
 *
 * @remarks Record identity is namespaced by the owning workspace.
 *
 * @typeParam Entity - Resource stored by the fixture.
 *
 * @param records - Backing map containing all fixture resources.
 *
 * @returns A create operation that retains workspace identity.
 *
 */
function createCreateOperation<Entity extends WorkspaceTestRecord>(
  records: Map<string, Entity>,
) {
  /**
   * Stores one resource under its workspace-scoped identifier.
   *
   * @remarks Repeated identifiers in other workspaces remain independent.
   *
   * @param workspaceId - Workspace owning the resource.
   *
   * @param item - Resource inserted into the fixture.
   *
   * @returns A promise that settles after insertion.
   *
   */
  function create(workspaceId: string, item: Entity): Promise<void> {
    records.set(getRecordKey(workspaceId, item.id), item);
    return Promise.resolve();
  }
  return create;
}

/**
 * Builds a fixture read operation for a workspace resource map.
 *
 * @remarks A missing or foreign resource resolves to null.
 *
 * @typeParam Entity - Resource stored by the fixture.
 *
 * @param records - Backing map containing all fixture resources.
 *
 * @returns A read operation that returns null for absent records.
 *
 */
function createReadOperation<Entity extends WorkspaceTestRecord>(
  records: Map<string, Entity>,
) {
  /**
   * Reads a resource from its owning workspace only.
   *
   * @remarks Another workspace's matching identifier appears absent.
   *
   * @param workspaceId - Workspace that must own the resource.
   *
   * @param id - Stable resource identifier.
   *
   * @returns The resource or null when absent.
   *
   */
  function read(workspaceId: string, id: string): Promise<Entity | null> {
    const record = records.get(getRecordKey(workspaceId, id)) ?? null;
    return Promise.resolve(record);
  }
  return read;
}

/**
 * Builds a fixture update operation for a workspace resource map.
 *
 * @remarks Updates do not cross workspace boundaries.
 *
 * @typeParam Entity - Resource stored by the fixture.
 *
 * @param records - Backing map containing all fixture resources.
 *
 * @param updatedAt - Timestamp written by the update operation.
 *
 * @returns An update operation that merges fields or returns null.
 *
 */
function createUpdateOperation<Entity extends WorkspaceTestRecord>(
  records: Map<string, Entity>,
  updatedAt: string,
) {
  /**
   * Updates a resource only when its workspace-scoped key exists.
   *
   * @remarks Missing and foreign records are left unchanged.
   *
   * @param workspaceId - Workspace that must own the resource.
   *
   * @param id - Stable resource identifier.
   *
   * @param changes - Validated partial resource update.
   *
   * @returns The updated resource or null when absent.
   *
   */
  async function update(
    workspaceId: string,
    id: string,
    changes: Partial<Entity>,
  ): Promise<Entity | null> {
    const key = getRecordKey(workspaceId, id);
    const item = records.get(key);
    const wasResourceNotFound = item === undefined;
    if (wasResourceNotFound) return Promise.resolve(null);
    const next = { ...item, ...changes, updatedAt };
    records.set(key, next);
    return Promise.resolve(next);
  }
  return update;
}
