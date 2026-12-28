import dexie, { type Table } from "dexie";

import {
  templateSchema,
  type Template,
} from "@nexsignvault/validation/templates";
import { serializeUtcTimestamp } from "@nexsignvault/validation/time";

import type { TemplateStore } from "@/templates/application/template-store.js";

/**
 * Stores one validated template with its owning workspace identifier.
 *
 * @remarks
 * The workspace and template identifier form the table's compound key.
 *
 */
interface TemplateRecord {
  /**
   * Workspace owning this persisted template.
   *
   * @remarks
   * The workspace is part of the compound IndexedDB key.
   *
   */
  readonly workspaceId: string;
  /**
   * Stable template identifier within its workspace.
   *
   * @remarks
   * This key prevents duplicates while allowing another workspace to use the
   * same identifier.
   *
   */
  readonly id: string;
  /**
   * Validated template metadata stored for this record.
   *
   * @remarks
   * The schema is checked again whenever records are read.
   *
   */
  readonly template: Template;
}

/**
 * Owns the IndexedDB schema for mock template persistence.
 *
 * @remarks
 * Template identity is unique within, rather than across, workspaces.
 *
 */
class TemplateDatabase extends dexie {
  /**
   * IndexedDB table keyed by workspace and template identifier.
   *
   * @remarks
   * The compound primary key enforces workspace-local uniqueness.
   *
   */
  readonly templates: Table<TemplateRecord, [string, string]>;

  /**
   * Opens the template database and installs its initial schema.
   *
   * @remarks
   * The schema establishes a compound workspace and template identifier key.
   *
   * @param name - Browser database name used by this mock store.
   *
   */
  constructor(name: string) {
    super(name);
    this.version(1).stores({ templates: "&[workspaceId+id],workspaceId" });
    this.templates = this.table("templates");
  }
}

/**
 * IndexedDB-backed workspace template persistence.
 *
 * @remarks
 * The compound key makes duplicate identifiers in other workspaces independent.
 *
 */
export class DexieTemplateStore implements TemplateStore {
  /**
   * Database connection used for all template reads and writes.
   *
   * @remarks
   * This adapter is instantiated only inside the mock backend.
   *
   */
  private readonly database: TemplateDatabase;

  /**
   * Opens the workspace-isolated template database.
   *
   * @remarks
   * A unique database name lets tests isolate their persistence state.
   *
   * @param name - Browser database name; test callers may provide an isolated one.
   *
   */
  constructor(name = "nexsignvault-mock-templates") {
    this.database = new TemplateDatabase(name);
  }

  /**
   * Lists validated templates for one workspace in update order.
   *
   * @remarks
   * Persisted values are parsed before the application receives them.
   *
   * @param workspaceId - Workspace whose templates are requested.
   *
   * @returns Stored templates ordered by most recent update.
   *
   */
  async list(workspaceId: string): Promise<Template[]> {
    const records = await this.database.templates
      .where("workspaceId")
      .equals(workspaceId)
      .toArray();
    return records
      .map((record) => templateSchema.parse(record.template))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  /**
   * Persists a new template under its owning workspace.
   *
   * @remarks
   * IndexedDB rejects a duplicate workspace and template identifier.
   *
   * @param workspaceId - Workspace that owns the template.
   *
   * @param template - Validated template to store.
   *
   * @returns A promise that resolves after the IndexedDB write.
   *
   */
  async create(workspaceId: string, template: Template): Promise<void> {
    await this.database.templates.add({
      workspaceId,
      id: template.id,
      template,
    });
  }

  /**
   * Reads and validates one workspace-owned template.
   *
   * @remarks
   * The compound key prevents returning a record from another workspace.
   *
   * @param workspaceId - Workspace that owns the template.
   *
   * @param id - Stable identifier within that workspace.
   *
   * @returns The template, or null when the scoped record does not exist.
   *
   */
  async read(workspaceId: string, id: string): Promise<Template | null> {
    const record = await this.database.templates.get([workspaceId, id]);
    const recordExists = record !== undefined;
    return recordExists ? templateSchema.parse(record.template) : null;
  }

  /**
   * Atomically updates and validates a workspace-owned template.
   *
   * @remarks
   * The record is not modified when it does not exist or fails schema parsing.
   *
   * @param workspaceId - Workspace that owns the template.
   *
   * @param id - Stable identifier within that workspace.
   *
   * @param changes - Validated fields to merge into the current record.
   *
   * @returns The updated template, or null when it does not exist.
   *
   */
  async update(
    workspaceId: string,
    id: string,
    changes: Partial<Template>,
  ): Promise<Template | null> {
    return this.database.transaction(
      "rw",
      this.database.templates,
      async () => {
        const record = await this.database.templates.get([workspaceId, id]);
        const recordExists = record !== undefined;
        if (!recordExists) return null;
        const next = templateSchema.parse({
          ...record.template,
          ...changes,
          updatedAt: serializeUtcTimestamp(new Date()),
        });
        await this.database.templates.put({ ...record, template: next });
        return next;
      },
    );
  }

  /**
   * Closes the IndexedDB connection owned by this adapter.
   *
   * @remarks
   * This releases the adapter's database connection for tests and teardown.
   *
   * @returns Nothing; the database is closed synchronously.
   *
   */
  close(): void {
    this.database.close();
  }
}
