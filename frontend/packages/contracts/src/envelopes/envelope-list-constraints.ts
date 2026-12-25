/**
 * Smallest row count offered by the envelope collection page-size selector.
 *
 * @remarks
 * This is a selectable convenience value, not the minimum valid page size.
 *
 */
const minimumPageSizeOption = 10;

/**
 * Default row count requested by envelope collection clients.
 *
 * @remarks
 * Keeping this option in the selector lets users return to the default size.
 *
 */
const defaultPageSizeOption = 25;

/**
 * Larger row count offered for users who want fewer page transitions.
 *
 * @remarks
 * The API accepts this value because it is below the maximum page size.
 *
 */
const largePageSizeOption = 50;

/**
 * Largest row count accepted for envelope collection requests.
 *
 * @remarks
 * The page-size selector includes this boundary as its final option.
 *
 */
const maximumPageSizeOption = 100;

/**
 * Defines stable limits and defaults for envelope collection requests.
 *
 * @remarks
 * Runtime validation and API clients use these values to keep accepted
 * pagination requests and the available page-size choices consistent.
 *
 */
export const envelopeListConstraints = {
  defaultPage: 1,
  defaultPageSize: defaultPageSizeOption,
  maximumPage: Number.MAX_SAFE_INTEGER,
  maximumPageSize: maximumPageSizeOption,
  maximumSearchLength: 120,
  maximumWorkspaceIdLength: 128,
  minimumPage: 1,
  pageSizeOptions: [
    minimumPageSizeOption,
    defaultPageSizeOption,
    largePageSizeOption,
    maximumPageSizeOption,
  ],
} as const;
