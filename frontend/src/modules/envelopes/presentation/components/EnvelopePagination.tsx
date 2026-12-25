import { Pagination, Skeleton } from "@nex-ui/react";
import { useCallback, useLayoutEffect, useRef } from "react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Translation key shared by the pagination group and its navigation controls.
 *
 * @remarks
 * The group remains labelled while its controls are temporarily unavailable.
 *
 */
const PAGINATION_NAVIGATION_KEY =
  "envelopes:envelope.list.paginationNavigation";

/**
 * Describes a server-driven envelope page and available page-size choices.
 *
 * @remarks
 * The server owns filtering and pagination; these callbacks request new query
 * values from the parent rather than changing a local result slice.
 *
 */
interface EnvelopePaginationProps {
  /**
   * Reports removal of navigation that currently contains focus.
   *
   * @remarks
   * The listing can transfer focus when a pending query replaces the controls.
   *
   */
  readonly onFocusedRemoval: () => void;
  /**
   * Requests a different one-based API page.
   *
   * @remarks
   * The parent updates the active collection query key.
   *
   */
  readonly onPageChange: (page: number) => void;
  /**
   * Requests a different page size and restarts the collection at page one.
   *
   * @remarks
   * Resetting avoids requesting a page beyond the new result range.
   *
   */
  readonly onPageSizeChange: (pageSize: number) => void;
  /**
   * Current page number returned by the envelope collection.
   *
   * @remarks
   * The API uses one-based page numbering.
   *
   */
  readonly page: number;
  /**
   * Current number of matching records requested per page.
   *
   * @remarks
   * The page-size selector marks this value as selected.
   *
   */
  readonly pageSize: number;
  /**
   * Available page sizes in the intended selection order.
   *
   * @remarks
   * The component preserves this order in the accessible selector.
   *
   */
  readonly pageSizeOptions: readonly number[];
  /**
   * Number of records matching the server-side query.
   *
   * @remarks
   * This total determines the visible range and available page navigation.
   *
   */
  readonly totalItems: number;
}

/**
 * Renders shared accessible navigation for the server-owned envelope pages.
 *
 * @remarks
 * Pagination emits requested changes; the application hook updates the query
 * key and the API remains responsible for filtering and slicing records.
 *
 * @param root0 - Current page, size choices, totals, and update callbacks.
 *
 * @param root0.onFocusedRemoval - Reports removal of focused navigation.
 *
 * @param root0.onPageChange - Callback requesting a one-based server page.
 *
 * @param root0.onPageSizeChange - Callback requesting a new page size.
 *
 * @param root0.page - Current page supplied by the collection response.
 *
 * @param root0.pageSize - Current number of matching records per page.
 *
 * @param root0.pageSizeOptions - Page sizes offered in display order.
 *
 * @param root0.totalItems - Total number of matching server records.
 *
 * @returns Localized page navigation, page-size selection, and result range.
 *
 */
export function EnvelopePagination({
  onFocusedRemoval,
  onPageChange,
  onPageSizeChange,
  page,
  pageSize,
  pageSizeOptions,
  totalItems,
}: EnvelopePaginationProps) {
  const { t } = useNexSignVaultTranslation();
  const paginationElement = useRef<HTMLDivElement | null>(null);
  const setPaginationElement = useCallback(
    (element: HTMLDivElement | null) => {
      const wasFocused =
        element === null &&
        paginationElement.current?.contains(document.activeElement) === true;
      if (wasFocused) {
        onFocusedRemoval();
      }

      paginationElement.current = element;
    },
    [onFocusedRemoval],
  );

  return (
    <div ref={setPaginationElement}>
      <Pagination
        className="pagination"
        labels={{
          firstPage: t("envelopes:envelope.list.firstPage"),
          lastPage: t("envelopes:envelope.list.lastPage"),
          navigation: t(PAGINATION_NAVIGATION_KEY),
          nextPage: t("envelopes:envelope.list.nextPage"),
          page: (pageNumber) =>
            t("envelopes:envelope.list.page", { page: pageNumber }),
          pageSize: t("envelopes:envelope.list.pageSize"),
          previousPage: t("envelopes:envelope.list.previousPage"),
          range: ({ from, to, total }) =>
            t("envelopes:envelope.list.pagination", { from, to, total }),
        }}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        page={page}
        pageSize={pageSize}
        pageSizeOptions={pageSizeOptions}
        totalItems={totalItems}
      />
    </div>
  );
}

/**
 * Reserves the pagination area while the current query has no validated data.
 *
 * @remarks
 * Decorative placeholders do not expose old ranges or actionable controls.
 *
 * @returns Inert geometry matching the page navigation area.
 *
 */
function PaginationPlaceholder() {
  return (
    <div aria-hidden="true" className="pagination pagination-placeholder">
      <Skeleton height="0.75rem" width="8rem" />
      <div className="pagination-placeholder-controls">
        <Skeleton height="var(--nex-control-height-sm)" width="7rem" />
        <Skeleton height="var(--nex-control-height-sm)" width="10rem" />
      </div>
    </div>
  );
}

/**
 * Owns the persistent pagination focus destination across query states.
 *
 * @remarks
 * The old controls are removed while their query is unresolved. When one
 * contained focus, the labelled group retains focus without showing old totals.
 *
 * @param props - Query readiness, server totals, and page callbacks.
 *
 * @returns A persistent group with navigation or decorative loading geometry.
 *
 */
export function EnvelopeResultPagination(
  props: Omit<EnvelopePaginationProps, "onFocusedRemoval"> & {
    /**
     * Whether the current query has validated server data.
     *
     * @remarks
     * Navigation is unavailable without current totals.
     *
     */
    readonly hasData: boolean;
    /**
     * Whether the current query is waiting for its first result.
     *
     * @remarks
     * Loading geometry replaces controls until the query settles.
     *
     */
    readonly isPending: boolean;
  },
) {
  const { t } = useNexSignVaultTranslation();
  const paginationRegion = useRef<HTMLDivElement>(null);
  const removedFocusedPagination = useRef(false);
  const recordFocusedRemoval = useCallback(() => {
    removedFocusedPagination.current = true;
  }, []);

  useLayoutEffect(() => {
    const shouldRestoreFocus =
      props.isPending &&
      removedFocusedPagination.current &&
      document.activeElement === document.body;
    if (shouldRestoreFocus) {
      paginationRegion.current?.focus();
    }

    removedFocusedPagination.current = false;
  });

  const shouldShowPlaceholder = props.isPending && !props.hasData;
  const canShowPagination = props.hasData && !props.isPending;

  return (
    <div
      aria-label={t(PAGINATION_NAVIGATION_KEY)}
      ref={paginationRegion}
      role="group"
      tabIndex={-1}
    >
      {shouldShowPlaceholder && <PaginationPlaceholder />}
      {canShowPagination && (
        <EnvelopePagination
          {...props}
          onFocusedRemoval={recordFocusedRemoval}
        />
      )}
    </div>
  );
}
