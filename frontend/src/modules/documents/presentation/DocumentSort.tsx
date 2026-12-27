import { Select } from "@nex-ui/react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import {
  matchesDocumentSize,
  type DocumentSizeRange,
} from "@/modules/documents/presentation/DocumentSizeFilter.js";

/**
 * Sort orders supported by the loaded document collection.
 *
 * @remarks
 * These presentation choices do not change the document API response order.
 *
 */
export type DocumentSortOrder =
  "newest" | "oldest" | "name" | "largest" | "smallest";

/**
 * Inputs for sorting one already-filtered collection.
 *
 * @remarks
 * Locale is only used for filename comparison.
 *
 */
interface DocumentSortOptions {
  /**
   * Selected attribute and ordering direction.
   *
   * @remarks
   * The value selects one stable comparator branch.
   *
   */
  readonly order: DocumentSortOrder;
  /**
   * Active application locale.
   *
   * @remarks
   * Only filename comparisons use locale rules.
   *
   */
  readonly locale: string;
}

/**
 * Sorts document metadata deterministically in the requested display order.
 *
 * @remarks
 * The selected locale is applied to names; identifiers break equal-value ties.
 *
 * @param documents - Filtered document metadata from the workspace collection.
 *
 * @param order - User-selected presentation order.
 *
 * @param locale - Active locale used for natural filename comparison.
 *
 * @returns A new sorted array without modifying the query cache data.
 *
 */
export function sortDocuments(
  documents: readonly DocumentMetadata[],
  order: DocumentSortOrder,
  locale: string,
): DocumentMetadata[] {
  const sorted = [...documents];
  sorted.sort((left, right) => {
    const compared = compareDocumentValues(left, right, { order, locale });
    const hasEqualPrimaryValue = compared === 0;
    if (!hasEqualPrimaryValue) return compared;
    return left.id.localeCompare(right.id);
  });
  return sorted;
}

/**
 * Compares documents using the selected attribute and order.
 *
 * @remarks
 * ISO timestamps compare chronologically as strings.
 *
 * @param left - First document in the comparison.
 *
 * @param right - Second document in the comparison.
 *
 * @param options - Selected comparison attribute and locale.
 *
 * @returns A negative, zero, or positive comparison result.
 *
 */
function compareDocumentValues(
  left: DocumentMetadata,
  right: DocumentMetadata,
  options: DocumentSortOptions,
): number {
  switch (options.order) {
    case "newest":
      return right.createdAt.localeCompare(left.createdAt);
    case "oldest":
      return left.createdAt.localeCompare(right.createdAt);
    case "name":
      return left.name.localeCompare(right.name, options.locale, {
        sensitivity: "base",
        numeric: true,
      });
    case "largest":
      return right.size - left.size;
    case "smallest":
      return left.size - right.size;
  }
}

/**
 * Filters by name and size before applying a presentation sort order.
 *
 * @remarks
 * Sorting operates on a copied array and never mutates query-cached metadata.
 *
 * @param documents - Workspace metadata returned by the document API.
 *
 * @param options - Search, size, locale and sorting selections.
 *
 * @param options.search - Normalized filename search text.
 *
 * @param options.sizeRange - Selected size range or empty for all sizes.
 *
 * @param options.locale - Active locale for search and filename sorting.
 *
 * @param options.sortOrder - Presentation order applied after filtering.
 *
 * @returns The filtered records in the selected order.
 *
 */
export function filterAndSortDocuments(
  documents: readonly DocumentMetadata[],
  options: {
    /**
     * Normalized text searched in filenames.
     *
     * @remarks
     * Callers normalize case using the active locale first.
     *
     */
    readonly search: string;
    /**
     * Selected size range or empty for all sizes.
     *
     * @remarks
     * The same boundaries are used by the size filter control.
     *
     */
    readonly sizeRange: DocumentSizeRange;
    /**
     * Active locale used for search and filename sorting.
     *
     * @remarks
     * It is passed to the runtime's locale-aware comparison.
     *
     */
    readonly locale: string;
    /**
     * Presentation order applied after filtering.
     *
     * @remarks
     * The API remains responsible for workspace scoping.
     *
     */
    readonly sortOrder: DocumentSortOrder;
  },
): DocumentMetadata[] {
  const filtered = documents.filter(
    (item) =>
      item.name.toLocaleLowerCase(options.locale).includes(options.search) &&
      matchesDocumentSize(item.size, options.sizeRange),
  );
  return sortDocuments(filtered, options.sortOrder, options.locale);
}

/**
 * Presents localized sort options for the document collection.
 *
 * @remarks
 * The caller owns the selected order and sorting lifecycle.
 *
 * @param props - Controlled value and selection callback.
 *
 * @param props.value - Currently selected document order.
 *
 * @param props.onChange - Updates the collection's presentation order.
 *
 * @returns An accessible Nex UI select control.
 *
 */
export function DocumentSort({
  value,
  onChange,
}: {
  /**
   * Current sorting order.
   *
   * @remarks
   * The default order follows newest-first API collection behavior.
   *
   */
  readonly value: DocumentSortOrder;
  /**
   * Updates the selected presentation order.
   *
   * @remarks
   * The collection applies this after active filters.
   *
   */
  readonly onChange: (value: DocumentSortOrder) => void;
}) {
  const { t } = useNexSignVaultTranslation();
  return (
    <Select
      className="listing-toolbar-control"
      label={t("secondary:documents.sortBy")}
      onValueChange={(nextValue) => {
        const hasSelectedOrder = nextValue !== "";
        if (hasSelectedOrder) onChange(nextValue);
      }}
      options={[
        { value: "newest", label: t("secondary:documents.sortNewest") },
        { value: "oldest", label: t("secondary:documents.sortOldest") },
        { value: "name", label: t("secondary:documents.sortName") },
        { value: "largest", label: t("secondary:documents.sortLargest") },
        { value: "smallest", label: t("secondary:documents.sortSmallest") },
      ]}
      value={value}
    />
  );
}
