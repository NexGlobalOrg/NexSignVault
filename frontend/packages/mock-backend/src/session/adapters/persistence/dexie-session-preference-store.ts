import dexie, { type Table } from "dexie";

import { sessionPreferencesSchema } from "@nexsignvault/validation/session";

import type {
  SessionLanguage,
  SessionPreferenceStore,
} from "@/session/application/session-preference-store.js";

/**
 * IndexedDB record for one user's persisted session preference.
 *
 * @remarks Stored preference values are validated on both reads and writes.
 *
 */
interface PreferenceRecord {
  /**
   * Identifier of the user whose preference is stored.
   *
   * @remarks The identifier is the table's primary key.
   *
   */
  readonly userId: string;
  /**
   * Language preference validated through the public session schema.
   *
   * @remarks It is shared across the user's authorized workspaces.
   *
   */
  readonly language: SessionLanguage;
}

/**
 * Versioned IndexedDB adapter for simulated user preferences.
 *
 * @remarks Database names can be overridden to isolate unit tests.
 *
 */
export class DexieSessionPreferenceStore implements SessionPreferenceStore {
  /**
   * Open connection that owns the user preference table.
   *
   * @remarks The mock worker retains it for its lifetime.
   *
   */
  private readonly database: dexie;
  /**
   * Preference records indexed by user identity.
   *
   * @remarks The application layer never depends on Dexie types.
   *
   */
  private readonly preferences: Table<PreferenceRecord, string>;

  /**
   * Opens the mock user-preference database.
   *
   * @remarks The schema creates an independent record for each user.
   *
   * @param name - Database name, optionally isolated for testing.
   *
   */
  constructor(name = "nexsignvault-mock-session-preferences") {
    this.database = new dexie(name);
    this.database.version(1).stores({ preferences: "&userId" });
    this.preferences = this.database.table("preferences");
  }

  /**
   * Reads a validated language for the requested user.
   *
   * @remarks Corrupt persisted values fail validation instead of being returned.
   *
   * @param userId - Authenticated user identifier.
   *
   * @returns The stored language or null if no record exists.
   *
   */
  async read(userId: string): Promise<SessionLanguage | null> {
    const record = await this.preferences.get(userId);
    const hasRecord = record !== undefined;
    return hasRecord
      ? sessionPreferencesSchema.parse({ language: record.language }).language
      : null;
  }

  /**
   * Validates and persists one user's language.
   *
   * @remarks A completed write is available to later database connections.
   *
   * @param userId - Authenticated user identifier.
   *
   * @param language - Supported session language.
   *
   * @returns A promise that resolves once the write commits.
   *
   */
  async write(userId: string, language: SessionLanguage): Promise<void> {
    const preference = sessionPreferencesSchema.parse({ language });
    await this.preferences.put({ userId, language: preference.language });
  }

  /**
   * Closes this adapter's IndexedDB connection.
   *
   * @remarks Tests close connections before removing their isolated databases.
   *
   * @returns Nothing.
   *
   */
  close(): void {
    this.database.close();
  }
}
