import { ErrorCodes } from "@nexsignvault/contracts";
import {
  contactCollectionSchema,
  contactConstraints,
  createContactSchema,
  listContactsQuerySchema,
  type Contact,
  type ListContactsQuery,
  updateContactSchema,
} from "@nexsignvault/validation/contacts";

import type { ContactStore } from "@/contacts/application/contact-store.js";
import {
  createWorkspaceCreateOperation,
  createWorkspaceDuplicateOperation,
  createWorkspacePaginatedListOperation,
  createWorkspaceUpdateOperation,
  type WorkspaceResourceResponse,
} from "@/shared/application/workspace-resource-operations.js";

/**
 * Response shape shared by all contact controller operations.
 *
 * @remarks
 * It keeps mock handlers aligned with the established envelope response
 * conventions.
 *
 */
export type ContactControllerResponse = WorkspaceResourceResponse;

/**
 * Contact lifecycle value assigned to newly created records.
 *
 * @remarks
 * Newly created contacts are available for envelope selection immediately.
 *
 */
const initialContactStatus = "active";
/**
 * Suffix distinguishing a duplicate from its source contact.
 *
 * @remarks
 * Duplicates retain a recognizable relationship to their original record.
 *
 */
const duplicateNameSuffix = " (copy)";
/**
 * Contract value used when a contact status filter is omitted.
 *
 * @remarks
 * The value preserves the production collection endpoint's unfiltered query.
 *
 */
const defaultStatusFilter = "all";

/**
 * Creates workspace-scoped contact HTTP operations for the mock API.
 *
 * @remarks
 * Each operation validates its input and scopes reads and writes to the
 * requested workspace before returning a contract-shaped response.
 *
 * @param store - Workspace-isolated contact persistence.
 *
 * @param createId - Injectable identifier source for deterministic behavior.
 *
 * @param clock - Injectable clock for deterministic timestamps.
 *
 * @returns Workspace-scoped contact operations.
 *
 */
export function createContactController(
  store: ContactStore,
  createId: () => string = crypto.randomUUID.bind(crypto),
  clock: () => Date = () => new Date(),
) {
  return {
    list: createWorkspacePaginatedListOperation({
      store,
      unfilteredStatus: defaultStatusFilter,
      getSearchText: (item) => `${item.name} ${item.email} ${item.company}`,
      getStatus: (item) => item.status,
      parseQuery: (input) => {
        const parsed = listContactsQuerySchema.safeParse(input);
        const isQueryValid = parsed.success;
        return isQueryValid ? parsed.data : null;
      },
      getSortValue: (item, query) => getContactSortValue(item, query.sortBy),
      parseCollection: (collection) =>
        contactCollectionSchema.parse(collection),
    }),
    create: createCreateOperation(store, createId, clock),
    update: createUpdateOperation(store),
    duplicate: createDuplicateOperation(store, createId, clock),
  };
}

/**
 * Selects the sortable contact field for the requested query order.
 *
 * @remarks
 * Each contract sort field maps to the corresponding contact property.
 *
 * @param item - Contact record being compared.
 *
 * @param sortBy - Validated sort field selected by the client.
 *
 * @returns The value used for primary sorting.
 *
 */
function getContactSortValue(
  item: Contact,
  sortBy: ListContactsQuery["sortBy"],
): string {
  switch (sortBy) {
    case "name":
      return item.name;
    case "email":
      return item.email;
    case "company":
      return item.company;
    case "createdAt":
      return item.createdAt;
    case "updatedAt":
      return item.updatedAt;
  }
}

/**
 * Creates a validated contact-creation operation.
 *
 * @remarks
 * Identifier and clock dependencies are injected so controller tests can
 * assert persisted records deterministically.
 *
 * @param store - Workspace-isolated contact persistence.
 *
 * @param createId - Identifier source for the new contact.
 *
 * @param clock - Clock source for creation and update timestamps.
 *
 * @returns Workspace-scoped creation operation.
 *
 */
function createCreateOperation(
  store: ContactStore,
  createId: () => string,
  clock: () => Date,
) {
  return createWorkspaceCreateOperation({
    store,
    parseInput: (body) => {
      const parsed = createContactSchema.safeParse(body);
      const isRequestBodyValid = parsed.success;
      if (!isRequestBodyValid) return null;
      return parsed.data;
    },
    buildEntity: (input, id, timestamp): Contact => ({
      id,
      name: input.name,
      email: input.email,
      company: input.company ?? "",
      status: initialContactStatus,
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
    createId,
    clock,
  });
}

/**
 * Creates a validated contact-update operation.
 *
 * @remarks
 * Only fields present in the request are persisted; unknown identifiers use
 * the same stable not-found problem as production operations.
 *
 * @param store - Workspace-isolated contact persistence.
 *
 * @returns Workspace-scoped update operation.
 *
 */
function createUpdateOperation(store: ContactStore) {
  return createWorkspaceUpdateOperation(
    store,
    parseContactChanges,
    ErrorCodes.ContactNotFound,
  );
}

/**
 * Validates contact update fields and removes absent values.
 *
 * @remarks Omitted fields must stay absent under exact optional property types.
 *
 * @param body - Untrusted contact update payload.
 *
 * @returns Validated partial contact or null for invalid input.
 *
 */
function parseContactChanges(body: unknown): Partial<Contact> | null {
  const parsed = updateContactSchema.safeParse(body);
  const isRequestBodyValid = parsed.success;
  if (!isRequestBodyValid) return null;
  const changes: Partial<Contact> = {};
  const { name, email, company, status } = parsed.data;
  const hasName = name !== undefined;
  if (hasName) changes.name = name;
  const hasEmail = email !== undefined;
  if (hasEmail) changes.email = email;
  const hasCompany = company !== undefined;
  if (hasCompany) changes.company = company;
  const hasStatus = status !== undefined;
  if (hasStatus) changes.status = status;
  return changes;
}

/**
 * Creates an active-copy operation for an existing contact.
 *
 * @remarks
 * Copies receive fresh identifiers and timestamps, while the copied name
 * remains within the contract's maximum allowed length.
 *
 * @param store - Workspace-isolated contact persistence.
 *
 * @param createId - Identifier source for the copy.
 *
 * @param clock - Clock source for the copy timestamps.
 *
 * @returns Workspace-scoped duplication operation.
 *
 */
function createDuplicateOperation(
  store: ContactStore,
  createId: () => string,
  clock: () => Date,
) {
  return createWorkspaceDuplicateOperation({
    store,
    notFoundErrorCode: ErrorCodes.ContactNotFound,
    buildCopy: (source, id, timestamp): Contact => ({
      ...source,
      id,
      name: `${source.name}${duplicateNameSuffix}`.slice(
        0,
        contactConstraints.maximumNameLength,
      ),
      status: initialContactStatus,
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
    createId,
    clock,
  });
}
