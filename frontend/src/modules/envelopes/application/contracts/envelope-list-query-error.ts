import type { ApiFailure } from "@/shared/errors/api-failure.js";

/**
 * Represents an envelope collection request that could not be completed.
 *
 * @remarks
 * The failure carries only normalized codes and validated field issues.
 *
 */
export class EnvelopeListQueryError extends Error {
  /**
   * Constructs the normalized collection-query error.
   *
   * @remarks
   * The message is deliberately generic and carries no server response text.
   *
   * @param failure - Safe API or transport failure data.
   *
   * @returns The named query error containing the normalized failure.
   *
   */
  constructor(readonly failure: ApiFailure) {
    super("The envelope collection request failed.");
    this.name = "EnvelopeListQueryError";
  }
}
