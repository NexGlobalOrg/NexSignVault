import type { ApiFailure } from "@/shared/errors/api-failure.js";

/**
 * Normalized current-session request failure.
 *
 * @remarks
 * Stable API failures cross the application boundary without transport details.
 *
 */
export class SessionRequestError extends Error {
  /**
   * Creates the session request error.
   *
   * @remarks
   * The normalized failure supplies stable error codes for localized UI.
   *
   * @param failure - Stable API failure for localized presentation.
   *
   */
  constructor(readonly failure: ApiFailure) {
    super("The session request failed.");
    this.name = "SessionRequestError";
  }
}
