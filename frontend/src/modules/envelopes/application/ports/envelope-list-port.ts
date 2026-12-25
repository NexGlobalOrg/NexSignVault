import type {
  EnvelopeCollection,
  ListEnvelopesQuery,
} from "@nexsignvault/validation/envelopes";

/**
 * Application boundary for querying the workspace envelope collection.
 *
 * @remarks
 * Infrastructure adapters implement this port using the canonical API.
 *
 */
export interface EnvelopeListPort {
  /**
   * Retrieves a filtered, sorted, and paginated envelope collection.
   *
   * @remarks
   * Implementations return validated API data without owning UI state.
   *
   * @param query - Normalized filters and pagination parameters.
   *
   * @param signal - Cancellation signal owned by the active query observer.
   *
   * @returns The validated collection and workspace-wide summary.
   *
   */
  readonly list: (
    query: ListEnvelopesQuery,
    signal: AbortSignal,
  ) => Promise<EnvelopeCollection>;
}
