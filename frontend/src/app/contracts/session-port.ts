import type { CurrentSessionResponse } from "@nexsignvault/validation/session";

/**
 * Presentation preferences accepted by the session update port.
 *
 * @remarks
 * It mirrors the supported session language contract.
 *
 */
export interface SessionPreferencesUpdate {
  /**
   * Preferred application language.
   *
   * @remarks
   * Only the two supported resource locales are accepted.
   *
   */
  readonly language: "en" | "pt-BR";
}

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
   * @param preferences - Validated language preference update.
   *
   * @param preferences.language - Supported language preference.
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
