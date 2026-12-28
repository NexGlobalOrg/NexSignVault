import type { ApiFailure } from "@/shared/errors/api-failure.js";

/**
 * Represents a global-search request failure safe to display in the UI.
 *
 * @remarks
 * It carries normalized codes rather than raw server response data.
 *
 */
export class GlobalSearchQueryError extends Error {
  /**
   * Creates the normalized search-query error.
   *
   * @remarks
   * UI consumers receive stable failure data rather than raw response content.
   *
   * @param failure - Validated API or normalized transport failure.
   *
   */
  constructor(readonly failure: ApiFailure) {
    super("The global search request failed.");
    this.name = "GlobalSearchQueryError";
  }
}
