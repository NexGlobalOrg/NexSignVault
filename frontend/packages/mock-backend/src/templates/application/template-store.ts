import type { Template } from "@nexsignvault/validation/templates";

/**
 * Persistence operations for workspace template records.
 *
 * @remarks
 * Implementations isolate records by workspace and are only used behind the
 * mock API's application boundary.
 *
 */
export interface TemplateStore {
  /**
   * Lists the templates owned by one workspace.
   *
   * @remarks
   * The result never includes records from a different workspace.
   *
   * @param workspaceId - Workspace owning the records.
   *
   * @returns The workspace template collection.
   *
   */
  readonly list: (workspaceId: string) => Promise<Template[]>;
  /**
   * Creates a new workspace-owned template.
   *
   * @remarks
   * The adapter enforces uniqueness within the selected workspace.
   *
   * @param workspaceId - Workspace owning the record.
   *
   * @param template - Validated template to persist.
   *
   * @returns A promise that resolves after persistence completes.
   *
   */
  readonly create: (workspaceId: string, template: Template) => Promise<void>;
  /**
   * Reads a template by its workspace-local identifier.
   *
   * @remarks
   * A missing record is reported as null instead of a persistence exception.
   *
   * @param workspaceId - Workspace owning the record.
   *
   * @param id - Stable identifier within that workspace.
   *
   * @returns The template or null when it is not present.
   *
   */
  readonly read: (workspaceId: string, id: string) => Promise<Template | null>;
  /**
   * Updates a template if it belongs to the requested workspace.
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
   * @returns The updated template or null when it is not present.
   *
   */
  readonly update: (
    workspaceId: string,
    id: string,
    changes: Partial<Template>,
  ) => Promise<Template | null>;
}
