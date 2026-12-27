/**
 * Minimum selectable page size offered by paginated collection controls.
 *
 * @remarks
 * It is the smallest page-size choice clients may request.
 *
 */
const minimumPageSizeOption = 10;

/**
 * Standard selectable page size offered by paginated collection controls.
 *
 * @remarks
 * It is the second page-size choice available in collection controls.
 *
 */
const standardPageSizeOption = 25;

/**
 * Large selectable page size offered by paginated collection controls.
 *
 * @remarks
 * It is the third page-size choice available in collection controls.
 *
 */
const largePageSizeOption = 50;

/**
 * Maximum selectable page size offered by paginated collection controls.
 *
 * @remarks
 * It matches the maximum page size accepted by collection endpoints.
 *
 */
const maximumPageSizeOption = 100;

/**
 * Shared page-size choices offered by paginated collection controls.
 *
 * @remarks
 * The default and maximum option are included so clients can return to the
 * default size or request the largest supported page.
 *
 */
const pageSizeOptions = [
  minimumPageSizeOption,
  standardPageSizeOption,
  largePageSizeOption,
  maximumPageSizeOption,
] as const;

/**
 * Shared sort directions accepted by paginated collection endpoints.
 *
 * @remarks
 * Collection queries accept only ascending or descending ordering.
 *
 */
const sortOrders = ["asc", "desc"] as const;

/**
 * Canonical defaults and limits for every paginated NexSignVault collection.
 *
 * @remarks
 * Runtime validation, OpenAPI parameters, mock handlers, and frontend query
 * state consume these values instead of duplicating pagination constants.
 *
 */
export const paginationConstraints = {
  defaultPage: 1,
  defaultPageSize: 25,
  defaultSortOrder: "desc",
  maximumPage: Number.MAX_SAFE_INTEGER,
  maximumPageSize: 100,
  maximumSearchLength: 120,
  minimumPage: 1,
  minimumPageSize: 1,
  pageSizeOptions,
  sortOrders,
} as const;
