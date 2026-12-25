import { TextInput } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import {
  DocumentSizeFilter,
  type DocumentSizeRange,
} from "@/modules/documents/presentation/DocumentSizeFilter.js";
import {
  DocumentSort,
  type DocumentSortOrder,
} from "@/modules/documents/presentation/DocumentSort.js";

/**
 * Controlled values and callbacks for document collection controls.
 *
 * @remarks
 * Search belongs to the caller; size and sorting state stay local to the page.
 *
 */
interface DocumentCollectionToolbarProps {
  /**
   * Number of records matching search and the size range.
   *
   * @remarks
   * The value is not a server-side total.
   *
   */
  readonly count: number;
  /**
   * Whether the collection response has loaded.
   *
   * @remarks
   * The count remains hidden during an initial request.
   *
   */
  readonly hasListData: boolean;
  /**
   * Updates caller-owned filename search text.
   *
   * @remarks
   * The current query is passed without normalization.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Updates the local size range selection.
   *
   * @remarks
   * Filtering is applied to the validated loaded collection.
   *
   */
  readonly onSizeRangeChange: (value: DocumentSizeRange) => void;
  /**
   * Updates the local sort selection.
   *
   * @remarks
   * Sorting does not change the collection API contract.
   *
   */
  readonly onSortOrderChange: (value: DocumentSortOrder) => void;
  /**
   * Localized search label and placeholder.
   *
   * @remarks
   * The value remains explicit for accessible input naming.
   *
   */
  readonly searchLabel: string;
  /**
   * Current caller-owned search text.
   *
   * @remarks
   * The input is controlled by the parent page.
   *
   */
  readonly searchText: string;
  /**
   * Current size filter selection.
   *
   * @remarks
   * Empty selects all supported file sizes.
   *
   */
  readonly sizeRange: DocumentSizeRange;
  /**
   * Current local sorting order.
   *
   * @remarks
   * Newest-first preserves the collection's initial order.
   *
   */
  readonly sortOrder: DocumentSortOrder;
}

/**
 * Presents search, size filtering and sorting for the loaded collection.
 *
 * @remarks
 * Control values remain explicit while layout wraps at narrow widths.
 *
 * @param props - Controlled toolbar values and state callbacks.
 *
 * @param props.count - Number of records currently matching local filters.
 *
 * @param props.hasListData - Whether a collection response has loaded.
 *
 * @param props.onSearch - Updates caller-owned filename search text.
 *
 * @param props.onSizeRangeChange - Updates the size range selection.
 *
 * @param props.onSortOrderChange - Updates the sort selection.
 *
 * @param props.searchLabel - Localized accessible name and placeholder.
 *
 * @param props.searchText - Current caller-owned search text.
 *
 * @param props.sizeRange - Current size filter value.
 *
 * @param props.sortOrder - Current sort value.
 *
 * @returns Responsive document collection controls.
 *
 */
export function DocumentCollectionToolbar({
  count,
  hasListData,
  onSearch,
  onSizeRangeChange,
  onSortOrderChange,
  searchLabel,
  searchText,
  sizeRange,
  sortOrder,
}: DocumentCollectionToolbarProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <div className="secondary-toolbar document-toolbar">
      {hasListData && (
        <span>
          {count} {t("secondary:documents.plural")}
        </span>
      )}
      <TextInput
        aria-label={searchLabel}
        placeholder={searchLabel}
        value={searchText}
        onChange={(event) => {
          onSearch(event.target.value);
        }}
      />
      <DocumentSizeFilter onChange={onSizeRangeChange} value={sizeRange} />
      <DocumentSort onChange={onSortOrderChange} value={sortOrder} />
    </div>
  );
}
