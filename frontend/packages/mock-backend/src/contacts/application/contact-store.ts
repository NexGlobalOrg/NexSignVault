import type { Contact } from "@nexsignvault/validation/contacts";

/**
 * Persistence operations for workspace contact records.
 *
 * @remarks
 * Implementations isolate records by workspace and are only used behind the
 * mock API's application boundary.
 *
 */
export interface ContactStore {
  /**
   * Lists the contacts owned by one workspace.
   *
   * @remarks
   * The result never includes records from a different workspace.
   *
   * @param workspaceId - Workspace owning the records.
   *
   * @returns The workspace contact collection.
   *
   */
  readonly list: (workspaceId: string) => Promise<Contact[]>;
  /**
   * Creates a new workspace-owned contact.
   *
   * @remarks
   * The adapter enforces uniqueness within the selected workspace.
   *
   * @param workspaceId - Workspace owning the record.
   *
   * @param contact - Validated contact to persist.
   *
   * @returns A promise that resolves after persistence completes.
   *
   */
  readonly create: (workspaceId: string, contact: Contact) => Promise<void>;
  /**
   * Reads a contact by its workspace-local identifier.
   *
   * @remarks
   * A missing record is reported as null instead of a persistence exception.
   *
   * @param workspaceId - Workspace owning the record.
   *
   * @param id - Stable identifier within that workspace.
   *
   * @returns The contact or null when it is not present.
   *
   */
  readonly read: (workspaceId: string, id: string) => Promise<Contact | null>;
  /**
   * Updates a contact if it belongs to the requested workspace.
   *
   * @remarks
   * Implementations must not update a record owned by another workspace.
   *
   * @param workspaceId - Workspace owning the record.
   *
   * @param id - Stable identifier within that workspace.
   *
   * @param changes - Fields to merge into the stored record.
   *
   * @returns The updated contact or null when it is not present.
   *
   */
  readonly update: (
    workspaceId: string,
    id: string,
    changes: Partial<Contact>,
  ) => Promise<Contact | null>;
}
