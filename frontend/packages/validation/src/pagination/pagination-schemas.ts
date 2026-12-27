import { z } from "zod";

import { paginationConstraints } from "@nexsignvault/contracts";

/**
 * Validated sort direction shared by paginated collection queries.
 *
 * @remarks
 * Absent values default to the canonical pagination sort direction.
 *
 */
export const paginationSortOrderSchema = z
  .enum(paginationConstraints.sortOrders)
  .default(paginationConstraints.defaultSortOrder);

/**
 * Shared paging, search, and ordering fields for paginated query schemas.
 *
 * @remarks
 * Resource-specific schemas compose these fields with their own sort field enum
 * and filters so every collection accepts one standardized request model.
 *
 */
export const paginationQueryFields = {
  page: z.coerce
    .number()
    .int()
    .min(paginationConstraints.minimumPage)
    .max(paginationConstraints.maximumPage)
    .default(paginationConstraints.defaultPage),
  pageSize: z.coerce
    .number()
    .int()
    .min(paginationConstraints.minimumPageSize)
    .max(paginationConstraints.maximumPageSize)
    .default(paginationConstraints.defaultPageSize),
  search: z
    .string()
    .trim()
    .max(paginationConstraints.maximumSearchLength)
    .optional(),
  sortOrder: paginationSortOrderSchema,
} as const;

/**
 * Creates a strict paginated collection query schema for one resource.
 *
 * @remarks
 * The schema composes shared pagination fields with the resource sort field
 * and any feature-specific filters.
 *
 * @typeParam SortBySchema - Zod schema for the resource sort-field enum.
 *
 * @typeParam FilterShape - Resource-specific filter fields composed unchanged.
 *
 * @param sortBySchema - Required resource-specific sort field selection.
 *
 * @param filterShape - Optional resource filter fields such as status or size.
 *
 * @returns A strict query schema containing shared pagination fields, filters,
 * and resource-specific sort selection.
 *
 */
export function createPaginatedQuerySchema<
  SortBySchema extends z.ZodType,
  FilterShape extends z.ZodRawShape = Record<string, never>,
>(sortBySchema: SortBySchema, filterShape?: FilterShape) {
  const filters = filterShape ?? ({} as FilterShape);

  return z.strictObject({
    ...paginationQueryFields,
    ...filters,
    sortBy: sortBySchema,
  });
}

/**
 * Shared paginated response model containing items and page metadata.
 *
 * @remarks
 * Every paginated collection endpoint returns this standardized shape.
 *
 * @typeParam Item - Resource item returned in the current page.
 *
 */
export interface PaginatedCollection<Item> {
  /**
   * Resource items contained in the current page.
   *
   * @remarks
   * Only items sliced for the clamped page are included.
   *
   */
  readonly items: Item[];
  /**
   * One-based page number actually returned.
   *
   * @remarks
   * The page is clamped to the available range.
   *
   */
  readonly page: number;
  /**
   * Requested number of items per page.
   *
   * @remarks
   * The size matches the validated query value.
   *
   */
  readonly pageSize: number;
  /**
   * Total number of matching items before pagination.
   *
   * @remarks
   * It includes items on pages beyond the current page.
   *
   */
  readonly totalItems: number;
  /**
   * Number of pages required for all matching items.
   *
   * @remarks
   * An empty collection still reports zero total pages.
   *
   */
  readonly totalPages: number;
}

/**
 * Creates a strict paginated collection response schema for one item schema.
 *
 * @remarks
 * The schema validates the standardized pagination metadata and each item.
 *
 * @typeParam ItemSchema - Zod schema validating each resource item.
 *
 * @param itemSchema - Zod schema for individual collection items.
 *
 * @returns A strict response schema with the standardized pagination model.
 *
 */
export function createPaginatedResponseSchema<ItemSchema extends z.ZodType>(
  itemSchema: ItemSchema,
) {
  return z.strictObject({
    items: z.array(itemSchema),
    page: z.number().int().min(paginationConstraints.minimumPage),
    pageSize: z
      .number()
      .int()
      .min(paginationConstraints.minimumPageSize)
      .max(paginationConstraints.maximumPageSize),
    totalItems: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  });
}
