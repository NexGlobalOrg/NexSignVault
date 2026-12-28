/**
 * Shared paginated collection result produced by mock list operations.
 *
 * @remarks
 * List operations return this shape before feature-specific response parsing.
 *
 * @typeParam Item - Resource item contained in the current page.
 *
 */
export interface PaginatedItems<Item> {
  /**
   * Matching items for the current page.
   *
   * @remarks
   * Only items sliced for the clamped page are included.
   *
   */
  readonly items: Item[];
  /**
   * One-based page number returned after clamping.
   *
   * @remarks
   * The page stays within the available page range.
   *
   */
  readonly page: number;
  /**
   * Requested maximum number of items per page.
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
 * Normalized request fields shared by paginated mock list operations.
 *
 * @remarks
 * Resource controllers extend this shape with feature-specific filters.
 *
 */
export interface PaginatedListQuery {
  /**
   * Optional search text supplied by the client.
   *
   * @remarks
   * Absent or blank text matches every resource.
   *
   */
  readonly search?: string | undefined;
  /**
   * One-based requested page number.
   *
   * @remarks
   * The pagination helper clamps out-of-range values.
   *
   */
  readonly page: number;
  /**
   * Requested maximum number of items per page.
   *
   * @remarks
   * The page size is validated by the feature query schema.
   *
   */
  readonly pageSize: number;
  /**
   * Resource-specific sort field selected by the client.
   *
   * @remarks
   * Features map this field to their own sortable value selector.
   *
   */
  readonly sortBy: string;
  /**
   * Direction applied to the primary sort value.
   *
   * @remarks
   * Ties are always broken by ascending identifier.
   *
   */
  readonly sortOrder: "asc" | "desc";
}

/**
 * Normalizes searchable text for case- and accent-insensitive matching.
 *
 * @remarks
 * Text is decomposed and stripped of combining marks before lowercasing.
 *
 * @param value - Persisted text or user query to normalize.
 *
 * @returns Lowercase text without decomposed Unicode combining marks.
 *
 */
function normalizeCollectionSearch(value: string): string {
  return value
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .toLocaleLowerCase("en");
}

/**
 * Checks whether searchable text matches an optional search query.
 *
 * @remarks
 * Both the resource text and the query use normalized comparison.
 *
 * @param searchableText - Combined resource fields available for matching.
 *
 * @param search - Optional query; empty or absent values match everything.
 *
 * @returns Whether the normalized searchable text contains the query.
 *
 */
export function matchesCollectionSearch(
  searchableText: string,
  search: string | undefined,
): boolean {
  const isSearchAbsent = search === undefined || search.trim().length === 0;
  if (isSearchAbsent) {
    return true;
  }
  const normalizedSearch = normalizeCollectionSearch(search.trim());
  return normalizeCollectionSearch(searchableText).includes(normalizedSearch);
}

/**
 * Compares two sort values using consistent string and numeric semantics.
 *
 * @remarks
 * Numeric pairs are subtracted directly while other values use locale-aware
 * comparison with numeric ordering enabled.
 *
 * @param left - Value from the first item.
 *
 * @param right - Value from the second item.
 *
 * @returns Negative, zero, or positive comparison result.
 *
 */
function compareCollectionValues(
  left: string | number,
  right: string | number,
): number {
  const isNumericPair = typeof left === "number" && typeof right === "number";
  if (isNumericPair) {
    return left - right;
  }
  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

/**
 * Selectors and direction used to order collection items.
 *
 * @remarks
 * Features provide sortable values and stable identifiers for their items.
 *
 * @typeParam Item - Resource item being ordered.
 *
 */
interface SortCollectionOptions<Item> {
  /**
   * Selects the primary sortable value for an item.
   *
   * @remarks
   * Numeric values are compared numerically; other values use string collation.
   *
   */
  readonly getSortValue: (item: Item) => string | number;
  /**
   * Selects the stable identifier used to break ties.
   *
   * @remarks
   * Ties are always ordered by ascending identifier.
   *
   */
  readonly getItemId: (item: Item) => string;
  /**
   * Direction applied to the primary comparison.
   *
   * @remarks
   * The identifier tie-breaker is not affected by this direction.
   *
   */
  readonly sortOrder: "asc" | "desc";
}

/**
 * Sorts items deterministically with an ascending identifier tie-breaker.
 *
 * @remarks
 * Sorting copies the input array so callers retain their original ordering.
 *
 * @typeParam Item - Resource item being ordered.
 *
 * @param items - Matching items before sorting.
 *
 * @param options - Sort value selector, direction, and identity selector.
 *
 * @param options.getSortValue - Selects the primary sortable value for an item.
 *
 * @param options.getItemId - Selects the stable identifier used to break ties.
 *
 * @param options.sortOrder - Direction applied to the primary comparison.
 *
 * @returns A new sorted array.
 *
 */
export function sortCollectionItems<Item>(
  items: readonly Item[],
  options: SortCollectionOptions<Item>,
): Item[] {
  return [...items].sort((left, right) => {
    const primaryComparison = compareCollectionValues(
      options.getSortValue(left),
      options.getSortValue(right),
    );
    const hasPrimaryDifference = primaryComparison !== 0;
    if (hasPrimaryDifference) {
      const isAscendingOrder = options.sortOrder === "asc";
      return isAscendingOrder ? primaryComparison : -primaryComparison;
    }
    return compareCollectionValues(
      options.getItemId(left),
      options.getItemId(right),
    );
  });
}

/**
 * Slices one bounded page from ordered collection items.
 *
 * @remarks
 * Out-of-range page numbers are clamped to the available page range.
 *
 * @typeParam Item - Resource item contained in the page.
 *
 * @param items - Ordered matching items.
 *
 * @param page - One-based requested page number.
 *
 * @param pageSize - Requested maximum number of items per page.
 *
 * @returns Items for the clamped current page and pagination metadata.
 *
 */
export function paginateCollectionItems<Item>(
  items: readonly Item[],
  page: number,
  pageSize: number,
): PaginatedItems<Item> {
  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const lastPage = Math.max(totalPages, 1);
  const currentPage = Math.max(1, Math.min(page, lastPage));
  const startIndex = (currentPage - 1) * pageSize;
  return {
    items: items.slice(startIndex, startIndex + pageSize),
    page: currentPage,
    pageSize,
    totalItems,
    totalPages,
  };
}
