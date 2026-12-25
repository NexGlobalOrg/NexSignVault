/**
 * Persisted language values supported by the session contract.
 *
 * @remarks These values identify translation resources, not workspace data.
 *
 */
export type SessionLanguage = "en" | "pt-BR";

/**
 * User-scoped persistence for mock session preferences.
 *
 * @remarks Implementations must not expose one user's preference to another.
 *
 */
export interface SessionPreferenceStore {
  /**
   * Reads the saved language for one user.
   *
   * @remarks Missing preferences fall back to the session default.
   *
   * @param userId - Authenticated user identifier.
   *
   * @returns The stored language, or null when no preference exists.
   *
   */
  readonly read: (userId: string) => Promise<SessionLanguage | null>;
  /**
   * Saves the user's selected language.
   *
   * @remarks The user identity, rather than workspace identity, is the key.
   *
   * @param userId - Authenticated user identifier.
   *
   * @param language - Language accepted by the session contract.
   *
   * @returns A promise that resolves after the write commits.
   *
   */
  readonly write: (userId: string, language: SessionLanguage) => Promise<void>;
}
