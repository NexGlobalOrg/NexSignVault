import type {
  CurrentSessionResponse,
  SessionPreferencesUpdate,
} from "@nexsignvault/validation/session";

export type { SessionPreferencesUpdate };

/**
 * Current-session capability supplied by application composition.
 *
 * @remarks
 * Implementations use HTTP and return only contract-validated session data.
 *
 */
export interface SessionPort {
  /**
   * Loads the authenticated user's active workspace context.
   *
   * @remarks
   * The adapter validates the response before the application consumes it.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns A validated session and workspace membership response.
   *
   */
  readonly getCurrentSession: (
    signal: AbortSignal,
  ) => Promise<CurrentSessionResponse>;
  /**
   * Updates presentation preferences through the authenticated session.
   *
   * @remarks
   * The implementation validates and persists only contract-supported fields.
   *
   * @param preferences - Validated partial presentation preference update.
   *
   * @param preferences.language - Optional supported language preference.
   *
   * @param preferences.timeZone - Optional Automatic or Manual IANA timezone preference.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns Updated session context.
   *
   */
  readonly updatePreferences: (
    preferences: SessionPreferencesUpdate,
    signal: AbortSignal,
  ) => Promise<CurrentSessionResponse>;
}
