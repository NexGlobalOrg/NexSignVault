import dexie, { type Table } from "dexie";

import {
  sessionPreferencesSchema,
  sessionPreferencesUpdateSchema,
} from "@nexsignvault/validation/session";
import type {
  SessionPreferences,
  SessionPreferencesUpdate,
} from "@nexsignvault/validation/session";

import type { SessionPreferenceStore } from "@/session/application/session-preference-store.js";

/**
 * IndexedDB record for one user's persisted session preferences.
 *
 * @remarks `timeZone` is optional only to read records written by the previous
 * language-only database schema; those records migrate to Automatic mode.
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
   * Language preference retained for legacy database compatibility.
   *
   * @remarks The value is validated on reads and writes.
   *
   */
  readonly language: SessionPreferences["language"];
  /**
   * Timezone preference added in schema version two.
   *
   * @remarks Absence on a version-one row means Automatic mode.
   *
   */
  readonly timeZone?: SessionPreferences["timeZone"];
}

/**
 * Schema version that introduced persisted timezone preferences.
 *
 * @remarks Version one stored language only and remains readable for migration.
 *
 */
const PREFERENCE_SCHEMA_VERSION = 2;
/**
 * IndexedDB table definition shared by both preference schema versions.
 *
 * @remarks The user identifier remains the primary key across versions.
 *
 */
const PREFERENCE_TABLE_SCHEMA = { preferences: "&userId" };

/**
 * Default preference used only when merging the first partial user update.
 *
 * @remarks The server fixture remains the fallback for users with no row.
 *
 */
const STORE_UPDATE_DEFAULTS: SessionPreferences = {
  language: "en",
  timeZone: { mode: "automatic" },
};

/**
 * Versioned IndexedDB adapter for simulated authenticated-user preferences.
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
   * Opens the mock user-preference database and migrates legacy rows lazily.
   *
   * @remarks Version two adds a timezone field without changing the user key;
   * old rows are interpreted as Automatic mode when read.
   *
   * @param name - Database name, optionally isolated for testing.
   *
   */
  constructor(name = "nexsignvault-mock-session-preferences") {
    this.database = new dexie(name);
    this.database.version(1).stores(PREFERENCE_TABLE_SCHEMA);
    this.database
      .version(PREFERENCE_SCHEMA_VERSION)
      .stores(PREFERENCE_TABLE_SCHEMA);
    this.preferences = this.database.table("preferences");
  }

  /**
   * Reads and validates saved preferences for the requested user.
   *
   * @remarks A language-only legacy record receives Automatic timezone mode.
   *
   * @param userId - Authenticated user identifier.
   *
   * @returns Complete validated preferences or null when absent.
   *
   */
  async read(userId: string): Promise<SessionPreferences | null> {
    const record = await this.preferences.get(userId);
    const hasRecord = record !== undefined;
    if (!hasRecord) return null;
    return sessionPreferencesSchema.parse({
      language: record.language,
      timeZone: record.timeZone ?? { mode: "automatic" },
    });
  }

  /**
   * Atomically merges and persists one user's preference update.
   *
   * @remarks The table transaction prevents concurrent language and timezone
   * changes from overwriting one another.
   *
   * @param userId - Authenticated user identifier.
   *
   * @param update - Partial validated preference update.
   *
   * @returns Promise resolving once the merge is stored.
   *
   */
  async write(userId: string, update: SessionPreferencesUpdate): Promise<void> {
    const parsedUpdate = sessionPreferencesUpdateSchema.parse(update);
    await this.database.transaction("rw", this.preferences, async () => {
      const existing = await this.preferences.get(userId);
      const hasExistingRecord = existing !== undefined;
      const current: SessionPreferences = hasExistingRecord
        ? sessionPreferencesSchema.parse({
            language: existing.language,
            timeZone: existing.timeZone ?? { mode: "automatic" },
          })
        : STORE_UPDATE_DEFAULTS;
      const merged = sessionPreferencesSchema.parse({
        ...current,
        ...parsedUpdate,
      });
      await this.preferences.put({
        userId,
        language: merged.language,
        timeZone: merged.timeZone,
      });
    });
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
