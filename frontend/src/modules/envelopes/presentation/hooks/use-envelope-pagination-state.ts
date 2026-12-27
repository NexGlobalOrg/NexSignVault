import { useState } from "react";

import { envelopeListConstraints } from "@nexsignvault/contracts";
import type { ListEnvelopesQuery } from "@nexsignvault/validation/envelopes";

import {
  readPositiveInteger,
  updateBrowserQuery,
  useBrowserLocation,
} from "@/shared/navigation/browser-location.js";

/**
 * Determines whether the current location is the envelope list.
 *
 * @remarks Other sections keep their independent transient list controls.
 *
 * @returns Whether pagination belongs to the current URL.
 *
 */
export function isEnvelopeLocation(): boolean {
  return /^\/envelopes\/?$/.test(window.location.pathname);
}

/**
 * Owns transient pagination for sections other than the envelope list.
 *
 * @remarks These controls are retained independently of the envelope URL.
 *
 * @returns Local values and setters.
 *
 */
function useLocalPaginationState() {
  const [localPage, setLocalPage] = useState(1);
  const [localPageSize, setLocalPageSize] = useState<number>(
    envelopeListConstraints.defaultPageSize,
  );
  const [localSortBy, setLocalSortBy] =
    useState<ListEnvelopesQuery["sortBy"]>("updatedAt");
  const [localSortOrder, setLocalSortOrder] =
    useState<ListEnvelopesQuery["sortOrder"]>("desc");
  return {
    localPage,
    localPageSize,
    localSortBy,
    localSortOrder,
    setLocalPage,
    setLocalPageSize,
    setLocalSortBy,
    setLocalSortOrder,
  };
}

/**
 * Resolves supported controls from the current URL.
 *
 * @remarks Invalid values use API defaults without modifying the location.
 *
 * @returns Validated envelope pagination and ordering.
 *
 */
function readUrlControls() {
  const parameters = new URLSearchParams(window.location.search);
  const isTitleSort = parameters.get("sortBy") === "title";
  const isAscendingSort = parameters.get("sortOrder") === "asc";
  return {
    page: readPositiveInteger(
      parameters.get("page"),
      1,
      envelopeListConstraints.maximumPage,
    ),
    pageSize: readPositiveInteger(
      parameters.get("pageSize"),
      envelopeListConstraints.defaultPageSize,
      envelopeListConstraints.maximumPageSize,
    ),
    sortBy: isTitleSort ? ("title" as const) : ("updatedAt" as const),
    sortOrder: isAscendingSort ? ("asc" as const) : ("desc" as const),
  };
}

/**
 * Writes a page to the current pagination source.
 *
 * @remarks History replacement is used for automatic page corrections.
 *
 * @param value - Requested page number.
 *
 * @param replace - Whether to replace the current history entry.
 *
 * @param setLocalPage - Updates transient state outside the envelope list.
 *
 * @returns Nothing; updates the active source.
 *
 */
function updatePage(
  value: number,
  replace: boolean,
  setLocalPage: (value: number) => void,
): void {
  const isUrlState = isEnvelopeLocation();
  const isFirstPage = value === 1;
  if (isUrlState)
    updateBrowserQuery({ page: isFirstPage ? null : String(value) }, replace);
  else setLocalPage(value);
}

/**
 * Builds pagination callbacks for the active location.
 *
 * @remarks Actions read the latest browser location at invocation time.
 *
 * @param local - Transient control setters for non-envelope sections.
 *
 * @returns Page, size and sorting callbacks.
 *
 */
function usePaginationActions(
  local: ReturnType<typeof useLocalPaginationState>,
) {
  /**
   * Resets or reconciles a page without creating a history entry.
   *
   * @remarks The server may clamp an unavailable page after a response.
   *
   * @param value - Requested one-based page.
   *
   * @returns Nothing; updates the active pagination source.
   *
   */
  function setPage(value: number): void {
    updatePage(value, true, local.setLocalPage);
  }

  /**
   * Changes the requested page as a user navigation.
   *
   * @remarks The browser back button restores the previous page.
   *
   * @param value - Requested one-based page.
   *
   * @returns Nothing; updates pagination state.
   *
   */
  function onPageChange(value: number): void {
    updatePage(value, false, local.setLocalPage);
  }

  /**
   * Changes the selected page size and restarts the collection.
   *
   * @remarks A single URL entry records both changes.
   *
   * @param value - Requested page size.
   *
   * @returns Nothing; resets the page and updates its size.
   *
   */
  function onPageSizeChange(value: number): void {
    const isUrlState = isEnvelopeLocation();
    if (isUrlState)
      updateBrowserQuery({ page: null, pageSize: String(value) }, false);
    else {
      local.setLocalPageSize(value);
      local.setLocalPage(1);
    }
  }

  /**
   * Changes the server sort while rejecting unsupported field names.
   *
   * @remarks Sorting restarts pagination and is represented in history.
   *
   * @param nextSortBy - Canonical collection field to order by.
   *
   * @param nextSortOrder - Requested sort direction.
   *
   * @returns Nothing; updates sorting and resets the page.
   *
   * @throws {RangeError} If the field is not part of the list contract.
   *
   */
  function onSortChange(
    nextSortBy: string,
    nextSortOrder: ListEnvelopesQuery["sortOrder"],
  ): void {
    const isUnsupportedSortField =
      nextSortBy !== "title" && nextSortBy !== "updatedAt";
    if (isUnsupportedSortField) {
      throw new RangeError("Envelope collection sort field is unsupported.");
    }
    const isUrlState = isEnvelopeLocation();
    if (isUrlState) {
      updateBrowserQuery(
        { page: null, sortBy: nextSortBy, sortOrder: nextSortOrder },
        false,
      );
    } else {
      local.setLocalSortBy(nextSortBy);
      local.setLocalSortOrder(nextSortOrder);
      local.setLocalPage(1);
    }
  }

  return { onPageChange, onPageSizeChange, onSortChange, setPage };
}

/**
 * Owns list pagination, sourcing envelope-list controls from the browser URL.
 *
 * @remarks Search terms remain transient because they may contain sensitive data.
 *
 * @returns Validated controls and callbacks for paging and sorting.
 *
 */
export function useEnvelopePaginationState() {
  useBrowserLocation();
  const local = useLocalPaginationState();
  const actions = usePaginationActions(local);
  const isUrlState = isEnvelopeLocation();
  const controls = isUrlState
    ? readUrlControls()
    : {
        page: local.localPage,
        pageSize: local.localPageSize,
        sortBy: local.localSortBy,
        sortOrder: local.localSortOrder,
      };
  const availableSizes: readonly number[] =
    envelopeListConstraints.pageSizeOptions;
  const isSelectableSize = availableSizes.includes(controls.pageSize);
  const pageSizeOptions = isSelectableSize
    ? availableSizes
    : [...availableSizes, controls.pageSize].sort(
        (left, right) => left - right,
      );
  return {
    ...controls,
    ...actions,
    pageSizeOptions,
  };
}
