import { expect, it } from "vitest";

import {
  matchesCollectionSearch,
  paginateCollectionItems,
  sortCollectionItems,
} from "@/shared/application/collection-query.js";

/**
 * Minimal record used to exercise shared collection sorting behavior.
 *
 * @remarks
 * Numeric and string fields cover both comparison branches.
 *
 */
interface SortableRecord {
  /**
   * Stable identifier used as the ascending tie-breaker.
   *
   * @remarks
   * The identifier breaks equal primary sort values.
   *
   */
  readonly id: string;
  /**
   * Numeric primary sort value.
   *
   * @remarks
   * Equal values force identifier tie-breaking in sorting tests.
   *
   */
  readonly order: number;
  /**
   * String value with numeric suffixes for locale-aware comparison.
   *
   * @remarks
   * It covers the string comparison branch of the shared comparator.
   *
   */
  readonly label: string;
}

/**
 * Records used by sorting scenarios.
 *
 * @remarks
 * The input order is intentionally not sorted.
 *
 */
const records: readonly SortableRecord[] = [
  { id: "b", order: 2, label: "item 2" },
  { id: "a", order: 2, label: "item 10" },
  { id: "c", order: 1, label: "item 1" },
];

it("matches normalized search text with optional accents and blank queries", () => {
  const searchableName = "João Silva";
  expect(matchesCollectionSearch(searchableName, "joao")).toBe(true);
  expect(matchesCollectionSearch(searchableName, "SILVA")).toBe(true);
  expect(matchesCollectionSearch(searchableName, undefined)).toBe(true);
  expect(matchesCollectionSearch(searchableName, "   ")).toBe(true);
  expect(matchesCollectionSearch(searchableName, "maria")).toBe(false);
});

it("sorts numeric values ascending and descending with identifier tie-breaks", () => {
  const ascending = [...records].sort((left, right) =>
    left.order === right.order
      ? left.id.localeCompare(right.id)
      : left.order - right.order,
  );
  expect(ascending.map((record) => record.id)).toEqual(["c", "a", "b"]);

  const sortedAscending = sortCollectionItems(records, {
    getItemId: (item) => item.id,
    getSortValue: (item) => item.order,
    sortOrder: "asc",
  });
  expect(sortedAscending.map((record) => record.id)).toEqual(["c", "a", "b"]);

  const sortedDescending = sortCollectionItems(records, {
    getItemId: (item) => item.id,
    getSortValue: (item) => item.order,
    sortOrder: "desc",
  });
  expect(sortedDescending.map((record) => record.id)).toEqual(["a", "b", "c"]);
  expect(records.map((record) => record.id)).toEqual(["b", "a", "c"]);
});

it("sorts string values with numeric-aware locale comparison", () => {
  const sorted = sortCollectionItems(records, {
    getItemId: (item) => item.id,
    getSortValue: (item) => item.label,
    sortOrder: "asc",
  });

  expect(sorted.map((record) => record.label)).toEqual([
    "item 1",
    "item 2",
    "item 10",
  ]);
});

it("paginates items and clamps out-of-range page requests", () => {
  const items = ["a", "b", "c", "d", "e"];
  const secondPage = paginateCollectionItems(items, 2, 2);
  expect(secondPage).toEqual({
    items: ["c", "d"],
    page: 2,
    pageSize: 2,
    totalItems: 5,
    totalPages: 3,
  });

  const clampedPage = paginateCollectionItems(items, 9, 2);
  expect(clampedPage).toEqual({
    items: ["e"],
    page: 3,
    pageSize: 2,
    totalItems: 5,
    totalPages: 3,
  });

  const emptyPage = paginateCollectionItems([], 1, 25);
  expect(emptyPage).toEqual({
    items: [],
    page: 1,
    pageSize: 25,
    totalItems: 0,
    totalPages: 0,
  });
});
