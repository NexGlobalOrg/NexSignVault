import { ErrorCodes } from "@nexsignvault/contracts";
import {
  createTemplateSchema,
  listTemplatesQuerySchema,
  templateCollectionSchema,
  templateConstraints,
  updateTemplateSchema,
  type Template,
} from "@nexsignvault/validation/templates";

import { createProblemResponse } from "@/envelopes/application/controllers/controller-response.js";
import {
  createWorkspaceCreateOperation,
  createWorkspaceDuplicateOperation,
  createWorkspaceListOperation,
  createWorkspaceUpdateOperation,
  type WorkspaceResourceResponse,
} from "@/shared/application/workspace-resource-operations.js";
import type { TemplateStore } from "@/templates/application/template-store.js";

/**
 * Response shape shared by all template controller operations.
 *
 * @remarks
 * It keeps mock handlers aligned with the established envelope response
 * conventions.
 *
 */
export type TemplateControllerResponse = WorkspaceResourceResponse;

/**
 * Template lifecycle value assigned to newly created records.
 *
 * @remarks
 * New templates always begin as drafts until explicitly published.
 *
 */
const initialTemplateStatus = "draft";
/**
 * Suffix distinguishing a duplicate from its source template.
 *
 * @remarks
 * Duplicates retain a recognizable relationship to their original record.
 *
 */
const duplicateNameSuffix = " (copy)";

/**
 * Creates workspace-scoped template HTTP operations for the mock API.
 *
 * @remarks
 * Each operation validates its input and scopes reads and writes to the
 * requested workspace before returning a contract-shaped response.
 *
 * @param store - Workspace-isolated template persistence.
 *
 * @param createId - Injectable identifier source for deterministic behavior.
 *
 * @param clock - Injectable clock for deterministic timestamps.
 *
 * @returns Workspace-scoped template operations.
 *
 */
export function createTemplateController(
  store: TemplateStore,
  createId: () => string = crypto.randomUUID.bind(crypto),
  clock: () => Date = () => new Date(),
) {
  const list = createWorkspaceListOperation({
    store,
    unfilteredStatus: "all",
    getSearchText: (item) => `${item.name} ${item.description}`,
    getStatus: (item) => item.status,
    parseCollection: (items) => templateCollectionSchema.parse({ items }),
  });
  return {
    list: async (workspaceId: string | null, input: unknown) => {
      const query = listTemplatesQuerySchema.safeParse(input);
      const isQueryValid = query.success;
      if (!isQueryValid) {
        return createProblemResponse(ErrorCodes.ValidationFailed);
      }
      return list(workspaceId, query.data.search ?? "", query.data.status);
    },
    create: createCreateOperation(store, createId, clock),
    update: createUpdateOperation(store),
    duplicate: createDuplicateOperation(store, createId, clock),
  };
}

/**
 * Creates a validated draft-template operation.
 *
 * @remarks
 * Identifier and clock dependencies are injected so controller tests can
 * assert persisted records deterministically.
 *
 * @param store - Workspace-isolated template persistence.
 *
 * @param createId - Identifier source for the new template.
 *
 * @param clock - Clock source for creation and update timestamps.
 *
 * @returns Workspace-scoped creation operation.
 *
 */
function createCreateOperation(
  store: TemplateStore,
  createId: () => string,
  clock: () => Date,
) {
  return createWorkspaceCreateOperation({
    store,
    parseInput: (body) => {
      const parsed = createTemplateSchema.safeParse(body);
      const isRequestBodyValid = parsed.success;
      if (!isRequestBodyValid) return null;
      return parsed.data;
    },
    buildEntity: (input, id, timestamp): Template => ({
      id,
      name: input.name,
      description: input.description ?? "",
      status: initialTemplateStatus,
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
    createId,
    clock,
  });
}

/**
 * Creates a validated template-update operation.
 *
 * @remarks
 * Only fields present in the request are persisted; unknown identifiers use
 * the same stable not-found problem as production operations.
 *
 * @param store - Workspace-isolated template persistence.
 *
 * @returns Workspace-scoped update operation.
 *
 */
function createUpdateOperation(store: TemplateStore) {
  return createWorkspaceUpdateOperation(
    store,
    parseTemplateChanges,
    ErrorCodes.TemplateNotFound,
  );
}

/**
 * Validates template update fields and removes absent values.
 *
 * @remarks Omitted fields must stay absent under exact optional property types.
 *
 * @param body - Untrusted template update payload.
 *
 * @returns Validated partial template or null for invalid input.
 *
 */
function parseTemplateChanges(body: unknown): Partial<Template> | null {
  const parsed = updateTemplateSchema.safeParse(body);
  const isRequestBodyValid = parsed.success;
  if (!isRequestBodyValid) return null;
  const changes: Partial<Template> = {};
  const { name, description, status } = parsed.data;
  const hasName = name !== undefined;
  if (hasName) changes.name = name;
  const hasDescription = description !== undefined;
  if (hasDescription) changes.description = description;
  const hasStatus = status !== undefined;
  if (hasStatus) changes.status = status;
  return changes;
}

/**
 * Creates a draft-copy operation for an existing template.
 *
 * @remarks
 * Copies receive fresh identifiers and timestamps, while the copied name
 * remains within the contract's maximum allowed length.
 *
 * @param store - Workspace-isolated template persistence.
 *
 * @param createId - Identifier source for the copy.
 *
 * @param clock - Clock source for the copy timestamps.
 *
 * @returns Workspace-scoped duplication operation.
 *
 */
function createDuplicateOperation(
  store: TemplateStore,
  createId: () => string,
  clock: () => Date,
) {
  return createWorkspaceDuplicateOperation({
    store,
    notFoundErrorCode: ErrorCodes.TemplateNotFound,
    buildCopy: (source, id, timestamp): Template => ({
      ...source,
      id,
      name: `${source.name}${duplicateNameSuffix}`.slice(
        0,
        templateConstraints.maximumNameLength,
      ),
      status: initialTemplateStatus,
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
    createId,
    clock,
  });
}
