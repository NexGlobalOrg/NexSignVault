import { Pagination } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Small option for compact document collections.
 *
 * @remarks
 * It shares the page-size choices displayed by the pagination selector.
 *
 */
const SMALL_PAGE_SIZE = 10;
/**
 * Default page size and middle selector option.
 *
 * @remarks
 * It leaves room for collection-level controls on typical workspaces.
 *
 */
const DEFAULT_PAGE_SIZE = 25;
/**
 * Largest page-size option for wide collection views.
 *
 * @remarks
 * It lets users reduce navigation for large visible lists.
 *
 */
const LARGE_PAGE_SIZE = 50;

/**
 * Page sizes offered for the locally filtered document collection.
 *
 * @remarks
 * The selected size remains available after the collection is refreshed.
 *
 */
const documentPageSizeOptions = [
  SMALL_PAGE_SIZE,
  DEFAULT_PAGE_SIZE,
  LARGE_PAGE_SIZE,
] as const;

/**
 * Default number of documents displayed on one page.
 *
 * @remarks
 * The same size is used before the user changes the pagination selector.
 *
 */
export const defaultDocumentPageSize = DEFAULT_PAGE_SIZE;

/**
 * Renders localized navigation for the loaded document collection.
 *
 * @remarks
 * Search and filtering remain over the full response; pagination only limits
 * the visible rows and does not change the document HTTP contract.
 *
 * @param props - Current page, page size, result total, and update callbacks.
 *
 * @param props.onPageChange - Updates the visible one-based page.
 *
 * @param props.onPageSizeChange - Updates the page size and resets the page.
 *
 * @param props.page - Current one-based page number.
 *
 * @param props.pageSize - Current number of rows per page.
 *
 * @param props.totalItems - Total number of filtered documents.
 *
 * @returns Accessible document collection navigation.
 *
 */
export function DocumentPagination({
  onPageChange,
  onPageSizeChange,
  page,
  pageSize,
  totalItems,
}: {
  /**
   * Updates the one-based page displayed by the collection.
   *
   * @remarks
   * The parent derives visible rows from this value.
   *
   */
  readonly onPageChange: (page: number) => void;
  /**
   * Changes the visible page size and restarts at the first page.
   *
   * @remarks
   * This callback is owned by the document collection view.
   *
   */
  readonly onPageSizeChange: (pageSize: number) => void;
  /**
   * Current one-based page number.
   *
   * @remarks
   * The value is clamped by the parent when results shrink.
   *
   */
  readonly page: number;
  /**
   * Current number of visible records per page.
   *
   * @remarks
   * The selector reflects this controlled value.
   *
   */
  readonly pageSize: number;
  /**
   * Count of documents matching the current search and size filter.
   *
   * @remarks
   * This total covers all locally matching results, not just visible rows.
   *
   */
  readonly totalItems: number;
}) {
  const { t } = useNexSignVaultTranslation();
  return (
    <Pagination
      className="pagination"
      labels={{
        firstPage: t("secondary:documents.firstPage"),
        lastPage: t("secondary:documents.lastPage"),
        navigation: t("secondary:documents.paginationNavigation"),
        nextPage: t("secondary:documents.nextPage"),
        page: (pageNumber) =>
          t("secondary:documents.page", { page: pageNumber }),
        pageSize: t("secondary:documents.pageSize"),
        previousPage: t("secondary:documents.previousPage"),
        range: ({ from, to, total }) =>
          t("secondary:documents.pagination", { from, to, total }),
      }}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      page={page}
      pageSize={pageSize}
      pageSizeOptions={documentPageSizeOptions}
      totalItems={totalItems}
    />
  );
}
