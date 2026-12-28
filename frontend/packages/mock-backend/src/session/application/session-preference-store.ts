import type {
  SessionPreferences,
  SessionPreferencesUpdate,
} from "@nexsignvault/validation/session";

/**
 * User-scoped persistence port for authenticated presentation preferences.
 *
 * @remarks
 * Implementations key by authenticated user identity, never workspace identity,
 * and preserve preferences omitted from partial updates.
 *
 */
export interface SessionPreferenceStore {
  /**
   * Reads saved preferences for one authenticated user.
   *
   * @remarks Missing records return null; legacy language-only records are
   * normalized to Automatic timezone mode by the persistence adapter.
   *
   * @param userId - Authenticated user identifier.
   *
   * @returns Complete preferences or null when no user preference is stored.
   *
   */
  readonly read: (userId: string) => Promise<SessionPreferences | null>;
  /**
   * Merges and saves a validated partial preference update for one user.
   *
   * @remarks Unspecified values remain unchanged; storage completion is awaited
   * before the API reports success.
   *
   * @param userId - Authenticated user identifier.
   *
   * @param update - At least one validated presentation preference.
   *
   * @returns Promise resolving after the write commits.
   *
   */
  readonly write: (
    userId: string,
    update: SessionPreferencesUpdate,
  ) => Promise<void>;
}
