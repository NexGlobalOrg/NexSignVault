import type {
  GlobalSearchQuery,
  GlobalSearchResponse,
} from "@nexsignvault/validation/search";

/**
 * Application capability for searching persisted resources within a workspace.
 *
 * @remarks
 * Infrastructure owns HTTP details; the query observer supplies cancellation.
 *
 */
export interface GlobalSearchPort {
  /**
   * Queries ranked workspace results using validated parameters.
   *
   * @remarks
   * Callers pass the active observer signal to cancel obsolete work.
   *
   * @param query - Search text and bounded result limit.
   *
   * @param signal - Active observer cancellation signal.
   *
   * @returns A validated response containing persisted envelope matches.
   *
   */
  readonly search: (
    query: GlobalSearchQuery,
    signal: AbortSignal,
  ) => Promise<GlobalSearchResponse>;
}
