import { ErrorCodes, type ErrorCode } from "@nexsignvault/contracts";
import { serializeUtcTimestamp } from "@nexsignvault/validation/time";
import { workspaceIdSchema } from "@nexsignvault/validation/workspace";

import { createProblemResponse } from "@/envelopes/application/controllers/controller-response.js";
import {
  matchesCollectionSearch,
  paginateCollectionItems,
  sortCollectionItems,
  type PaginatedItems,
  type PaginatedListQuery,
} from "@/shared/application/collection-query.js";

/**
 * HTTP response returned by a workspace resource controller.
 *
 * @remarks Its body stays untrusted until the HTTP adapter validates it.
 *
 */
export interface WorkspaceResourceResponse {
  /**
   * Response status sent by the controller.
   *
   * @remarks Success and failure statuses follow the shared API contract.
   *
   */
  readonly status: number;
  /**
   * Media type used by the HTTP handler.
   *
   * @remarks Controllers return JSON or Problem Details responses.
   *
   */
  readonly contentType: string;
  /**
   * Response payload awaiting HTTP serialization.
   *
   * @remarks Feature adapters validate successful entity data separately.
   *
   */
  readonly body: object;
}

/**
 * Persistence operations needed by shared workspace resource actions.
 *
 * @remarks
 * Feature stores satisfy these operations with their own validated entity.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 */
interface WorkspaceResourceStore<Entity extends object> {
  /**
   * Reads one resource inside the requested workspace.
   *
   * @remarks Missing records are returned as null.
   *
   * @param workspaceId - Owning workspace.
   *
   * @param id - Workspace-local resource identifier.
   *
   * @returns The matching resource or null.
   *
   */
  readonly read: (workspaceId: string, id: string) => Promise<Entity | null>;
  /**
   * Persists a new resource inside the requested workspace.
   *
   * @remarks Stores enforce workspace isolation.
   *
   * @param workspaceId - Owning workspace.
   *
   * @param entity - Validated resource to persist.
   *
   * @returns A promise that settles after persistence.
   *
   */
  readonly create: (workspaceId: string, entity: Entity) => Promise<void>;
  /**
   * Applies resource changes inside the requested workspace.
   *
   * @remarks Missing or out-of-workspace records are returned as null.
   *
   * @param workspaceId - Owning workspace.
   *
   * @param id - Workspace-local resource identifier.
   *
   * @param changes - Validated partial entity values.
   *
   * @returns The updated resource or null.
   *
   */
  readonly update: (
    workspaceId: string,
    id: string,
    changes: Partial<Entity>,
  ) => Promise<Entity | null>;
  /**
   * Lists every resource owned by a workspace.
   *
   * @remarks Stores must not return resources from other workspaces.
   *
   * @param workspaceId - Owning workspace.
   *
   * @returns The workspace resource collection.
   *
   */
  readonly list: (workspaceId: string) => Promise<Entity[]>;
}

/**
 * Configuration for a workspace-scoped collection query.
 *
 * @remarks Feature-specific selectors preserve each resource's search fields.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 */
interface WorkspaceListOptions<Entity extends object> {
  /**
   * Feature persistence used to load workspace records.
   *
   * @remarks The store enforces tenant isolation.
   *
   */
  readonly store: Pick<WorkspaceResourceStore<Entity>, "list">;
  /**
   * Provides searchable fields for case-insensitive matching.
   *
   * @remarks The feature chooses only fields exposed by its collection query.
   *
   */
  readonly getSearchText: (entity: Entity) => string;
  /**
   * Returns the contract status used by the optional status filter.
   *
   * @remarks Unfiltered requests bypass this selector.
   *
   */
  readonly getStatus: (entity: Entity) => string;
  /**
   * Status sentinel meaning no status filtering should be applied.
   *
   * @remarks It matches the collection endpoint query contract.
   *
   */
  readonly unfilteredStatus: string;
  /**
   * Validates and shapes the feature-specific collection response.
   *
   * @remarks The response is checked before it leaves the controller.
   *
   */
  readonly parseCollection: (items: Entity[]) => object;
}

/**
 * Minimal identity contract required by paginated workspace resources.
 *
 * @remarks
 * Shared pagination helpers sort ties by this identifier.
 *
 */
interface IdentifiableWorkspaceEntity {
  /**
   * Workspace-local resource identifier.
   *
   * @remarks
   * It breaks sort ties deterministically.
   *
   */
  id: string;
}

/**
 * Normalized query fields with an optional status filter.
 *
 * @remarks
 * Feature endpoints may omit the status filter to list every status.
 *
 */
interface StatusFilteredListQuery extends PaginatedListQuery {
  /**
   * Optional status filter accepted by the feature endpoint.
   *
   * @remarks
   * Absent or sentinel values disable status filtering.
   *
   */
  readonly status?: string | undefined;
}

/**
 * Configuration for a paginated workspace-scoped collection query.
 *
 * @remarks
 * Feature controllers validate their own query schema, filters, sort selector,
 * and response schema while the shared operation owns search, ordering,
 * pagination, workspace checks, and response transport metadata.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 * @typeParam Query - Normalized query shape accepted by the feature endpoint.
 *
 */
interface WorkspacePaginatedListOptions<
  Entity extends IdentifiableWorkspaceEntity,
  Query extends StatusFilteredListQuery,
> {
  /**
   * Persistence used to load every workspace record before querying.
   *
   * @remarks
   * The store enforces tenant isolation.
   *
   */
  readonly store: Pick<WorkspaceResourceStore<Entity>, "list">;
  /**
   * Validates untrusted request query values.
   *
   * @remarks
   * Null rejects the request with a validation problem response.
   *
   */
  readonly parseQuery: (input: unknown) => Query | null;
  /**
   * Provides searchable fields for normalized matching.
   *
   * @remarks
   * Matching ignores case and accents.
   *
   */
  readonly getSearchText: (entity: Entity) => string;
  /**
   * Returns the contract status filter value for a resource.
   *
   * @remarks
   * It is compared with the normalized query status.
   *
   */
  readonly getStatus: (entity: Entity) => string;
  /**
   * Status sentinel meaning no status filter is active.
   *
   * @remarks
   * It matches the collection endpoint query contract.
   *
   */
  readonly unfilteredStatus: string;
  /**
   * Selects the primary sortable value for the query's sort field.
   *
   * @remarks
   * The feature maps its sort field to a resource value.
   *
   */
  readonly getSortValue: (entity: Entity, query: Query) => string | number;
  /**
   * Validates and shapes the paginated collection response.
   *
   * @remarks
   * The response is checked before it leaves the controller.
   *
   */
  readonly parseCollection: (collection: PaginatedItems<Entity>) => object;
}

/**
 * Creates a validated, paginated workspace collection operation.
 *
 * @remarks
 * Query validation, status/search filtering, deterministic sorting, page
 * slicing, workspace access checks and response validation run in one shared
 * flow for every paginated mock resource.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 * @typeParam Query - Normalized query shape accepted by the feature endpoint.
 *
 * @param options - Persistence, query, filtering, sorting, and validation hooks.
 *
 * @returns An operation producing a validated paginated collection response.
 *
 */
export function createWorkspacePaginatedListOperation<
  Entity extends IdentifiableWorkspaceEntity,
  Query extends StatusFilteredListQuery,
>(options: WorkspacePaginatedListOptions<Entity, Query>) {
  return async (
    workspaceId: string | null,
    input: unknown,
  ): Promise<WorkspaceResourceResponse> => {
    const resolvedWorkspace = resolveWorkspaceId(workspaceId);
    const isWorkspaceUnavailable = resolvedWorkspace === null;
    if (isWorkspaceUnavailable)
      return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
    const query = options.parseQuery(input);
    const isQueryInvalid = query === null;
    if (isQueryInvalid) {
      return createProblemResponse(ErrorCodes.ValidationFailed);
    }
    const records = await options.store.list(resolvedWorkspace);
    const matchingRecords = records.filter((record) => {
      const matchesSearch = matchesCollectionSearch(
        options.getSearchText(record),
        query.search,
      );
      const selectedStatus = query.status;
      const shouldFilterStatus =
        selectedStatus !== undefined &&
        selectedStatus !== options.unfilteredStatus;
      const matchesStatus =
        !shouldFilterStatus || options.getStatus(record) === selectedStatus;
      return matchesSearch && matchesStatus;
    });
    const sortedRecords = sortCollectionItems(matchingRecords, {
      getItemId: (record) => record.id,
      getSortValue: (record) => options.getSortValue(record, query),
      sortOrder: query.sortOrder,
    });
    const collection = paginateCollectionItems(
      sortedRecords,
      query.page,
      query.pageSize,
    );
    return {
      status: 200,
      contentType: "application/json",
      body: options.parseCollection(collection),
    };
  };
}

/**
 * Configuration for creating a workspace resource from validated input.
 *
 * @remarks The shared operation owns validation response and persistence flow.
 *
 * @typeParam Input - Feature-specific input accepted by the create schema.
 *
 * @typeParam Entity - Validated resource persisted by the feature store.
 *
 */
interface WorkspaceCreateOptions<Input, Entity extends object> {
  /**
   * Persistence used to save the newly created resource.
   *
   * @remarks Creation remains scoped to the validated workspace.
   *
   */
  readonly store: Pick<WorkspaceResourceStore<Entity>, "create">;
  /**
   * Validates an untrusted request body.
   *
   * @remarks Null indicates that the feature schema rejected the input.
   *
   */
  readonly parseInput: (body: unknown) => Input | null;
  /**
   * Builds the feature resource with generated identity and time values.
   *
   * @remarks Feature-specific defaults remain in the owning controller.
   *
   */
  readonly buildEntity: (input: Input, id: string, timestamp: string) => Entity;
  /**
   * Supplies a deterministic or random identifier.
   *
   * @remarks Tests inject a stable sequence.
   *
   */
  readonly createId: () => string;
  /**
   * Supplies creation and update timestamps.
   *
   * @remarks Tests inject a stable clock.
   *
   */
  readonly clock: () => Date;
}

/**
 * Configuration for copying a workspace resource.
 *
 * @remarks Feature callbacks control copy-specific defaults and naming.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 */
interface WorkspaceDuplicateOptions<Entity extends object> {
  /**
   * Persistence used to read and create workspace resources.
   *
   * @remarks Both operations retain workspace isolation.
   *
   */
  readonly store: Pick<WorkspaceResourceStore<Entity>, "read" | "create">;
  /**
   * Stable error used when the source resource is not available.
   *
   * @remarks The code is specific to the owning feature's resource.
   *
   */
  readonly notFoundErrorCode: ErrorCode;
  /**
   * Creates the feature-specific copy with its new identity values.
   *
   * @remarks Lifecycle defaults and display-name rules remain feature-owned.
   *
   */
  readonly buildCopy: (source: Entity, id: string, timestamp: string) => Entity;
  /**
   * Supplies a deterministic or random identifier.
   *
   * @remarks Tests inject a stable sequence.
   *
   */
  readonly createId: () => string;
  /**
   * Supplies the copy's creation and update timestamps.
   *
   * @remarks Tests inject a stable clock.
   *
   */
  readonly clock: () => Date;
}

/**
 * Resolves a request workspace against the shared identifier contract.
 *
 * @remarks Invalid or missing values fail closed as an unavailable workspace.
 *
 * @param value - Untrusted workspace identifier from the request.
 *
 * @returns The validated identifier or null.
 *
 */
function resolveWorkspaceId(value: string | null): string | null {
  const parsed = workspaceIdSchema.safeParse(value);
  const isWorkspaceIdValid = parsed.success;
  if (!isWorkspaceIdValid) return null;
  return parsed.data;
}

/**
 * Creates a filtered, validated workspace collection operation.
 *
 * @remarks Search and status semantics are configured by the owning feature.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 * @param options - Persistence, search, status, and response validation rules.
 *
 * @returns The workspace-scoped collection operation.
 *
 */
export function createWorkspaceListOperation<Entity extends object>(
  options: WorkspaceListOptions<Entity>,
) {
  return async (
    workspaceId: string | null,
    search = "",
    status = options.unfilteredStatus,
  ): Promise<WorkspaceResourceResponse> => {
    const resolvedWorkspace = resolveWorkspaceId(workspaceId);
    const isWorkspaceUnavailable = resolvedWorkspace === null;
    if (isWorkspaceUnavailable)
      return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
    let items = await options.store.list(resolvedWorkspace);
    const normalizedSearch = search.trim().toLowerCase();
    const hasSearchTerm = normalizedSearch.length > 0;
    if (hasSearchTerm) {
      items = items.filter((item) =>
        options.getSearchText(item).toLowerCase().includes(normalizedSearch),
      );
    }
    const shouldFilterByStatus = status !== options.unfilteredStatus;
    if (shouldFilterByStatus) {
      items = items.filter((item) => options.getStatus(item) === status);
    }
    return {
      status: 200,
      contentType: "application/json",
      body: options.parseCollection(items),
    };
  };
}

/**
 * Creates a validated, workspace-scoped resource creation operation.
 *
 * @remarks Workspace checks precede schema validation and persistence.
 *
 * @typeParam Input - Feature-specific input accepted by its create schema.
 *
 * @typeParam Entity - Validated resource persisted by the feature store.
 *
 * @param options - Validation, persistence, identity, and clock dependencies.
 *
 * @returns A creation operation that produces a contract response.
 *
 */
export function createWorkspaceCreateOperation<Input, Entity extends object>(
  options: WorkspaceCreateOptions<Input, Entity>,
) {
  return async (
    workspaceId: string | null,
    body: unknown,
  ): Promise<WorkspaceResourceResponse> => {
    const resolvedWorkspace = resolveWorkspaceId(workspaceId);
    const isWorkspaceUnavailable = resolvedWorkspace === null;
    if (isWorkspaceUnavailable)
      return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
    const input = options.parseInput(body);
    const isRequestBodyInvalid = input === null;
    if (isRequestBodyInvalid)
      return createProblemResponse(ErrorCodes.ValidationFailed);
    const timestamp = serializeUtcTimestamp(options.clock());
    const entity = options.buildEntity(input, options.createId(), timestamp);
    await options.store.create(resolvedWorkspace, entity);
    return {
      status: 201,
      contentType: "application/json",
      body: entity,
    };
  };
}

/**
 * Creates a validated, workspace-scoped update operation for a resource.
 *
 * @remarks Feature parsing remains in the owning controller; persistence,
 * workspace errors, and not-found responses are shared.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 * @param store - Feature persistence supporting workspace updates.
 *
 * @param parseChanges - Validates and narrows the untrusted update body.
 *
 * @param notFoundErrorCode - Stable error for a missing feature resource.
 *
 * @returns An update operation that produces a contract response.
 *
 */
export function createWorkspaceUpdateOperation<Entity extends object>(
  store: Pick<WorkspaceResourceStore<Entity>, "update">,
  parseChanges: (body: unknown) => Partial<Entity> | null,
  notFoundErrorCode: ErrorCode,
) {
  return async (
    workspaceId: string | null,
    id: string,
    body: unknown,
  ): Promise<WorkspaceResourceResponse> => {
    const resolvedWorkspace = resolveWorkspaceId(workspaceId);
    const isWorkspaceUnavailable = resolvedWorkspace === null;
    if (isWorkspaceUnavailable)
      return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
    const changes = parseChanges(body);
    const isRequestBodyInvalid = changes === null;
    if (isRequestBodyInvalid)
      return createProblemResponse(ErrorCodes.ValidationFailed);
    const updated = await store.update(resolvedWorkspace, id, changes);
    if (updated === null) return createProblemResponse(notFoundErrorCode);
    return {
      status: 200,
      contentType: "application/json",
      body: updated,
    };
  };
}

/**
 * Creates a workspace-scoped copy operation for a persisted resource.
 *
 * @remarks
 * The feature callback controls copy-specific fields while this operation
 * standardizes lookup, identifiers, timestamps, persistence, and errors.
 *
 * @typeParam Entity - Validated resource returned by the owning feature.
 *
 * @param options - Persistence, error, copy, identifier, and clock dependencies.
 *
 * @returns A duplicate operation that produces a contract response.
 *
 */
export function createWorkspaceDuplicateOperation<Entity extends object>(
  options: WorkspaceDuplicateOptions<Entity>,
) {
  return async (
    workspaceId: string | null,
    id: string,
  ): Promise<WorkspaceResourceResponse> => {
    const resolvedWorkspace = resolveWorkspaceId(workspaceId);
    const isWorkspaceUnavailable = resolvedWorkspace === null;
    if (isWorkspaceUnavailable)
      return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
    const source = await options.store.read(resolvedWorkspace, id);
    const wasSourceNotFound = source === null;
    if (wasSourceNotFound)
      return createProblemResponse(options.notFoundErrorCode);
    const timestamp = serializeUtcTimestamp(options.clock());
    const copy = options.buildCopy(source, options.createId(), timestamp);
    await options.store.create(resolvedWorkspace, copy);
    return {
      status: 201,
      contentType: "application/json",
      body: copy,
    };
  };
}
