import dexie, { type Table } from "dexie";

import { contactSchema, type Contact } from "@nexsignvault/validation/contacts";
import { serializeUtcTimestamp } from "@nexsignvault/validation/time";

import type { ContactStore } from "@/contacts/application/contact-store.js";

/**
 * Stores one validated contact with its owning workspace identifier.
 *
 * @remarks
 * The workspace and contact identifier form the table's compound key.
 *
 */
interface ContactRecord {
  /**
   * Workspace owning this persisted contact.
   *
   * @remarks
   * The workspace is part of the compound IndexedDB key.
   *
   */
  readonly workspaceId: string;
  /**
   * Stable contact identifier within its workspace.
   *
   * @remarks
   * This key prevents duplicates while allowing another workspace to use the
   * same identifier.
   *
   */
  readonly id: string;
  /**
   * Validated contact metadata stored for this record.
   *
   * @remarks
   * The schema is checked again whenever records are read.
   *
   */
  readonly contact: Contact;
}

/**
 * Owns the IndexedDB schema for mock contact persistence.
 *
 * @remarks
 * Contact identity is unique within, rather than across, workspaces.
 *
 */
class ContactDatabase extends dexie {
  /**
   * IndexedDB table keyed by workspace and contact identifier.
   *
   * @remarks
   * The compound primary key enforces workspace-local uniqueness.
   *
   */
  readonly contacts: Table<ContactRecord, [string, string]>;

  /**
   * Opens the contact database and installs its initial schema.
   *
   * @remarks
   * The schema establishes a compound workspace and contact identifier key.
   *
   * @param name - Browser database name used by this mock store.
   *
   */
  constructor(name: string) {
    super(name);
    this.version(1).stores({ contacts: "&[workspaceId+id],workspaceId" });
    this.contacts = this.table("contacts");
  }
}

/**
 * IndexedDB-backed workspace contact persistence.
 *
 * @remarks
 * The compound key makes duplicate identifiers in other workspaces independent.
 *
 */
export class DexieContactStore implements ContactStore {
  /**
   * Database connection used for all contact reads and writes.
   *
   * @remarks
   * This adapter is instantiated only inside the mock backend.
   *
   */
  private readonly database: ContactDatabase;

  /**
   * Opens the workspace-isolated contact database.
   *
   * @remarks
   * A unique database name lets tests isolate their persistence state.
   *
   * @param name - Browser database name; test callers may provide an isolated one.
   *
   */
  constructor(name = "nexsignvault-mock-contacts") {
    this.database = new ContactDatabase(name);
  }

  /**
   * Lists validated contacts for one workspace in update order.
   *
   * @remarks
   * Persisted values are parsed before the application receives them.
   *
   * @param workspaceId - Workspace whose contacts are requested.
   *
   * @returns Stored contacts ordered by most recent update.
   *
   */
  async list(workspaceId: string): Promise<Contact[]> {
    const records = await this.database.contacts
      .where("workspaceId")
      .equals(workspaceId)
      .toArray();
    return records
      .map((record) => contactSchema.parse(record.contact))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  /**
   * Persists a new contact under its owning workspace.
   *
   * @remarks
   * IndexedDB rejects a duplicate workspace and contact identifier.
   *
   * @param workspaceId - Workspace that owns the contact.
   *
   * @param contact - Validated contact to store.
   *
   * @returns A promise that resolves after the IndexedDB write.
   *
   */
  async create(workspaceId: string, contact: Contact): Promise<void> {
    await this.database.contacts.add({ workspaceId, id: contact.id, contact });
  }

  /**
   * Reads and validates one workspace-owned contact.
   *
   * @remarks
   * The compound key prevents returning a record from another workspace.
   *
   * @param workspaceId - Workspace that owns the contact.
   *
   * @param id - Stable identifier within that workspace.
   *
   * @returns The contact, or null when the scoped record does not exist.
   *
   */
  async read(workspaceId: string, id: string): Promise<Contact | null> {
    const record = await this.database.contacts.get([workspaceId, id]);
    const recordExists = record !== undefined;
    return recordExists ? contactSchema.parse(record.contact) : null;
  }

  /**
   * Atomically updates and validates a workspace-owned contact.
   *
   * @remarks
   * The record is not modified when it does not exist or fails schema parsing.
   *
   * @param workspaceId - Workspace that owns the contact.
   *
   * @param id - Stable identifier within that workspace.
   *
   * @param changes - Validated fields to merge into the current record.
   *
   * @returns The updated contact, or null when it does not exist.
   *
   */
  async update(
    workspaceId: string,
    id: string,
    changes: Partial<Contact>,
  ): Promise<Contact | null> {
    return this.database.transaction("rw", this.database.contacts, async () => {
      const record = await this.database.contacts.get([workspaceId, id]);
      const recordExists = record !== undefined;
      if (!recordExists) return null;
      const next = contactSchema.parse({
        ...record.contact,
        ...changes,
        updatedAt: serializeUtcTimestamp(new Date()),
      });
      await this.database.contacts.put({ ...record, contact: next });
      return next;
    });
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
