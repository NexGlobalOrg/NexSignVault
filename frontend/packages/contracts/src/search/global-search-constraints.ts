/**
 * Shared query and result limits for the workspace-scoped global search API.
 *
 * @remarks
 * Frontend and mock-backend validation use these values to keep their
 * boundaries aligned.
 *
 */
export const globalSearchConstraints = {
  /** Minimum number of characters required before a search query is accepted. */
  minimumQueryLength: 2,
  /** Maximum normalized query length accepted by the API. */
  maximumQueryLength: 120,
  /** Default number of ranked envelope results returned by one request. */
  defaultResultLimit: 10,
  /** Maximum result count a caller may request. */
  maximumResultLimit: 20,
} as const;
