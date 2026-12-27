import { Button, PageHeader } from "@nex-ui/react";
import { useEffect, useState } from "react";

import type {
  DocumentMetadata,
  ListDocumentsQuery,
} from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { DocumentPort } from "@/modules/documents/application/document-port.js";
import { DocumentCollectionToolbar } from "@/modules/documents/presentation/DocumentCollectionToolbar.js";
import { DocumentError } from "@/modules/documents/presentation/DocumentError.js";
import { defaultDocumentPageSize } from "@/modules/documents/presentation/DocumentPagination.js";
import { DocumentResults } from "@/modules/documents/presentation/DocumentResults.js";
import type { DocumentSizeRange } from "@/modules/documents/presentation/DocumentSizeFilter.js";
import type { DocumentSortOrder } from "@/modules/documents/presentation/DocumentSort.js";
import { DocumentUpload } from "@/modules/documents/presentation/DocumentUpload.js";
import { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";
import {
  useDocumentUrlControls,
  useSyncDocumentPage,
} from "@/modules/documents/presentation/use-document-url-controls.js";

/**
 * Dependencies and workspace state for the document library.
 *
 * @remarks
 * The application supplies the port and owns navigation and search state.
 *
 */
interface DocumentsPageProps {
  /**
   * Workspace cache scope.
   *
   * @remarks
   * Separates cached collections.
   *
   */
  readonly workspaceId: string;
  /**
   * Configured document operations.
   *
   * @remarks
   * The port owns HTTP details.
   *
   */
  readonly documents: DocumentPort;
  /**
   * Current search text.
   *
   * @remarks
   * Filtering is local to the loaded collection.
   *
   */
  readonly search: string;
  /**
   * Search update callback.
   *
   * @remarks
   * The application owns the value.
   *
   */
  readonly onSearch: (value: string) => void;
}

/**
 * Request state returned by the document library hook.
 *
 * @remarks
 * Subcomponents consume the same query and mutation instances.
 *
 */
type Library = ReturnType<typeof useDocumentLibrary>;

/**
 * Request states needed for operation-specific document failure feedback.
 *
 * @remarks
 * Each boolean selects the matching normalized request error.
 *
 */
interface DocumentOperationErrorsProps {
  /**
   * Shared document query and mutation state.
   *
   * @remarks
   * The operation errors are read from this common request state.
   *
   */
  readonly library: Library;
  /**
   * Whether the most recent upload failed.
   *
   * @remarks
   * A failed batch keeps its retryable files in the upload dialog.
   *
   */
  readonly isUploadError: boolean;
  /**
   * Whether the most recent download failed.
   *
   * @remarks
   * The message is normalized by the shared document error component.
   *
   */
  readonly isDownloadError: boolean;
  /**
   * Whether the most recent deletion failed.
   *
   * @remarks
   * The confirmation remains open for retry after this error.
   *
   */
  readonly isRemoveError: boolean;
}

/**
 * Dependencies for the filtered document collection composition.
 *
 * @remarks
 * Search is owned by navigation while list operations are shared by the page.
 *
 */
interface DocumentCollectionProps {
  /**
   * Search text for the loaded collection.
   *
   * @remarks
   * Matching is case-insensitive in the current locale.
   *
   */
  readonly search: string;
  /**
   * Updates the caller-owned search text.
   *
   * @remarks
   * The current query is passed without normalization.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Selected server-side file-size range.
   *
   * @remarks
   * It is passed through the document list query.
   *
   */
  readonly sizeRange: DocumentSizeRange;
  /**
   * Selected localized server-side sort order.
   *
   * @remarks
   * It maps to stable API sort fields and directions.
   *
   */
  readonly sortOrder: DocumentSortOrder;
  /**
   * One-based server page currently requested.
   *
   * @remarks
   * Page state resets for collection-control changes.
   *
   */
  readonly page: number;
  /**
   * Number of records requested per server page.
   *
   * @remarks
   * The server controls visible row slicing.
   *
   */
  readonly pageSize: number;
  /**
   * Updates the server-side file-size range.
   *
   * @remarks
   * Collection changes restart server pagination at page one.
   *
   */
  readonly onSizeRangeChange: (value: DocumentSizeRange) => void;
  /**
   * Updates the server-side sort order.
   *
   * @remarks
   * Collection changes restart server pagination at page one.
   *
   */
  readonly onSortOrderChange: (value: DocumentSortOrder) => void;
  /**
   * Requests a different server page.
   *
   * @remarks
   * The callback updates the active query key.
   *
   */
  readonly onPageChange: (value: number) => void;
  /**
   * Requests a new server page size.
   *
   * @remarks
   * Page state resets to one after a size change.
   *
   */
  readonly onPageSizeChange: (value: number) => void;
  /**
   * Shared document query and mutation state.
   *
   * @remarks
   * Only successfully loaded metadata is displayed.
   *
   */
  readonly library: Library;
}

/**
 * Presents independent upload, download, and collection feedback.
 *
 * @remarks
 * A failed list request offers an explicit retry.
 *
 * @param root0 - Request state.
 *
 * @param root0.library - Document query and mutation state.
 *
 * @returns Loading and error feedback for active operations.
 *
 */
function DocumentFeedback({
  library,
}: {
  /**
   * Document request state.
   *
   * @remarks
   * Query and mutation feedback remain independent.
   *
   */
  readonly library: Library;
}) {
  const { t } = useNexSignVaultTranslation();
  const isUploadError = library.upload.isError;
  const isDownloadError = library.download.isError;
  const isRemoveError = library.remove.isError;
  const isListError = library.list.isError;
  return (
    <>
      <DocumentCopyFeedback library={library} />
      <DocumentOperationErrors
        isDownloadError={isDownloadError}
        isRemoveError={isRemoveError}
        isUploadError={isUploadError}
        library={library}
      />
      {isListError && (
        <div>
          <DocumentError error={library.list.error} />
          <Button
            loading={library.list.isFetching}
            loadingLabel={t("secondary:documents.retrying")}
            onClick={() => {
              void library.list.refetch();
            }}
          >
            {t("secondary:documents.retry")}
          </Button>
        </div>
      )}
    </>
  );
}

/**
 * Presents errors from independent document mutation operations.
 *
 * @remarks
 * Each failure remains visible until its own operation is retried or reset.
 *
 * @param props - Mutation failure states and their normalized errors.
 *
 * @param props.library - Document query and mutation state.
 *
 * @param props.isUploadError - Whether upload currently has an error.
 *
 * @param props.isDownloadError - Whether download currently has an error.
 *
 * @param props.isRemoveError - Whether deletion currently has an error.
 *
 * @returns Localized errors for failed operations.
 *
 */
function DocumentOperationErrors({
  library,
  isUploadError,
  isDownloadError,
  isRemoveError,
}: DocumentOperationErrorsProps) {
  return (
    <>
      {isUploadError && <DocumentError error={library.upload.error} />}
      {isDownloadError && <DocumentError error={library.download.error} />}
      {isRemoveError && <DocumentError error={library.remove.error} />}
    </>
  );
}

/**
 * Reports copy progress and failures independently of other operations.
 *
 * @remarks
 * No success is displayed until the server confirms the persisted copy.
 *
 * @param props - Shared workspace document operation state.
 *
 * @param props.library - Document query and mutation state.
 *
 * @returns Localized loading or error feedback.
 *
 */
function DocumentCopyFeedback({
  library,
}: Parameters<typeof DocumentFeedback>[0]) {
  const isError = library.duplicate.isError;
  return isError ? <DocumentError error={library.duplicate.error} /> : null;
}

/**
 * Determines whether server document controls currently restrict results.
 *
 * @remarks
 * Every supported size range is explicit; an empty range means unfiltered.
 *
 * @param search - Caller-owned route search text.
 *
 * @param sizeRange - Selected server size range.
 *
 * @returns Whether active search or size criteria should show no-match copy.
 *
 */
function hasDocumentFilter(
  search: string,
  sizeRange: DocumentSizeRange,
): boolean {
  const hasSearchFilter = search.trim().length > 0;
  const isSmallSize = sizeRange === "small";
  const isMediumSize = sizeRange === "medium";
  const isLargeSize = sizeRange === "large";
  return hasSearchFilter || isSmallSize || isMediumSize || isLargeSize;
}

/**
 * Determines whether loaded search results are revalidating in the background.
 *
 * @remarks
 * Pending search feedback appears only when cached data exists and a search
 * term remains active.
 *
 * @param hasCollection - Whether cached collection data has loaded.
 *
 * @param isFetching - Whether the active list request is refetching.
 *
 * @param searchText - Current caller-owned search text.
 *
 * @returns Whether search revalidation feedback should be shown.
 *
 */
function isSearchRevalidating(
  hasCollection: boolean,
  isFetching: boolean,
  searchText: string,
): boolean {
  const hasSearch = searchText.trim().length > 0;
  const isRevalidating = hasCollection && isFetching;
  return isRevalidating && hasSearch;
}

/**
 * Reads document rows from a loaded collection response.
 *
 * @remarks
 * Missing loaded data falls back to an empty page without fabricating rows.
 *
 * @param collection - Loaded collection data, when available.
 *
 * @returns Visible document rows for the current response.
 *
 */
function getCollectionItems(
  collection: Library["list"]["data"],
): readonly DocumentMetadata[] {
  const items = collection?.items;
  return items ?? [];
}

/**
 * Reads the total matching count from a loaded collection response.
 *
 * @remarks
 * The fallback uses the visible row count when totals are unavailable.
 *
 * @param collection - Loaded collection data, when available.
 *
 * @param items - Visible rows for the current response.
 *
 * @returns Total matching records reported for pagination.
 *
 */
function getCollectionTotal(
  collection: Library["list"]["data"],
  items: readonly DocumentMetadata[],
): number {
  const totalItems = collection?.totalItems;
  return totalItems ?? items.length;
}

/**
 * Filters and renders the loaded document collection.
 *
 * @remarks
 * Search and size filtering apply to the currently loaded workspace collection.
 *
 * @param props - Page state and document operations.
 *
 * @param props.search - Search text owned by the application.
 *
 * @param props.onSearch - Callback updating the search text.
 *
 * @param props.library - Document query and mutation state.
 *
 * @param props.sizeRange - Selected server-side size range.
 *
 * @param props.sortOrder - Selected server-side sort order.
 *
 * @param props.page - Current requested server page.
 *
 * @param props.pageSize - Current requested page size.
 *
 * @param props.onSizeRangeChange - Updates size range and resets pagination.
 *
 * @param props.onSortOrderChange - Updates sort order and resets pagination.
 *
 * @param props.onPageChange - Requests a server page.
 *
 * @param props.onPageSizeChange - Updates page size and resets pagination.
 *
 * @returns The search toolbar and available document rows.
 *
 */
function DocumentCollection(props: DocumentCollectionProps) {
  const { t } = useNexSignVaultTranslation();
  const { library, search: searchText, sizeRange } = props;
  const collection = library.list.data;
  const isCollectionLoaded = collection !== undefined;
  const isInitialLoading = library.list.isLoading;
  const isLoadingResults = !isCollectionLoaded && isInitialLoading;
  const shouldShowResults = isCollectionLoaded || isLoadingResults;
  const isFetchingResults = isCollectionLoaded && library.list.isFetching;
  const isSearchPending = isSearchRevalidating(
    isCollectionLoaded,
    library.list.isFetching,
    searchText,
  );
  const items = getCollectionItems(collection);
  const totalItems = getCollectionTotal(collection, items);
  const hasFilter = hasDocumentFilter(searchText, sizeRange);
  const toolbarProps = {
    count: totalItems,
    hasListData: isCollectionLoaded,
    isCountPending: isInitialLoading,
    isSearchPending,
    onSearch: props.onSearch,
    onSizeRangeChange: props.onSizeRangeChange,
    onSortOrderChange: props.onSortOrderChange,
    searchLabel: t("secondary:documents.search"),
    searchText,
    sizeRange,
    sortOrder: props.sortOrder,
  };
  const resultsProps = {
    hasFilter,
    isFetching: isFetchingResults,
    isLoading: isLoadingResults,
    items,
    library,
    onPageChange: props.onPageChange,
    onPageSizeChange: props.onPageSizeChange,
    page: props.page,
    pageSize: props.pageSize,
    totalItems,
  };
  return (
    <>
      <DocumentCollectionToolbar {...toolbarProps} />
      <DocumentFeedback library={library} />
      {shouldShowResults && <DocumentResults {...resultsProps} />}
    </>
  );
}

/**
 * Presents search, size filtering and sorting for the loaded collection.
 *
 * @remarks
 * Controls retain independent state while the count reflects all selections.
 *
 * @param props - Controlled toolbar values and state callbacks.
 *
 * @returns Responsive document collection controls.
 *
 */
const sortSelections: Record<
  DocumentSortOrder,
  Pick<ListDocumentsQuery, "sortBy" | "sortOrder">
> = {
  newest: { sortBy: "createdAt", sortOrder: "desc" },
  oldest: { sortBy: "createdAt", sortOrder: "asc" },
  name: { sortBy: "name", sortOrder: "asc" },
  largest: { sortBy: "size", sortOrder: "desc" },
  smallest: { sortBy: "size", sortOrder: "asc" },
};

/**
 * Controlled values serialized into the document server query.
 *
 * @remarks
 * These values remain presentation-owned while the server owns matching.
 *
 */
interface DocumentListQueryInput {
  /**
   * Caller-owned route search text.
   *
   * @remarks
   * Whitespace-only values are omitted from the server query.
   *
   */
  readonly search: string;
  /**
   * Selected server-side size range.
   *
   * @remarks
   * An empty range requests every document size.
   *
   */
  readonly sizeRange: DocumentSizeRange;
  /**
   * Selected presentation sort order.
   *
   * @remarks
   * It maps to the canonical server sort fields.
   *
   */
  readonly sortOrder: DocumentSortOrder;
  /**
   * Requested one-based server page.
   *
   * @remarks
   * The API validates the lower and upper page bounds.
   *
   */
  readonly page: number;
  /**
   * Requested records per server page.
   *
   * @remarks
   * The value is limited by the shared collection contract.
   *
   */
  readonly pageSize: number;
}

/**
 * Creates normalized server query parameters from controlled collection state.
 *
 * @remarks
 * Whitespace-only search is omitted while size, sort and pagination remain explicit.
 *
 * @param input - Controlled search, filter, sort and pagination values.
 *
 * @returns A validated server list query shape.
 *
 */
function createDocumentListQuery(
  input: DocumentListQueryInput,
): ListDocumentsQuery {
  const hasSearch = input.search.trim().length > 0;
  return {
    search: hasSearch ? input.search.trim() : undefined,
    sizeRange: input.sizeRange,
    page: input.page,
    pageSize: input.pageSize,
    ...sortSelections[input.sortOrder],
  };
}

/**
 * Owns collection controls and resets them when workspace scope changes.
 *
 * @remarks
 * Each workspace starts on the default server page and sort.
 *
 * @param workspaceId - Active workspace whose controls belong to it.
 *
 * @returns Controlled collection values and page update callbacks.
 *
 */
function useDocumentCollectionControls(workspaceId: string) {
  const [sizeRange, setSizeRange] = useState<DocumentSizeRange>("");
  const [sortOrder, setSortOrder] = useState<DocumentSortOrder>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultDocumentPageSize);
  useEffect(() => {
    setSizeRange("");
    setSortOrder("newest");
    setPage(1);
    setPageSize(defaultDocumentPageSize);
  }, [workspaceId]);
  return {
    page,
    pageSize,
    setPage,
    setPageSize,
    setSizeRange,
    setSortOrder,
    sizeRange,
    sortOrder,
  };
}

/**
 * Selects URL-backed controls for the document route.
 *
 * @remarks Standalone consumers retain their local workspace-scoped controls.
 *
 * @param workspaceId - Active workspace for local collection state.
 *
 * @returns Current controls and user page navigation.
 *
 */
function useDocumentControls(workspaceId: string) {
  const localControls = useDocumentCollectionControls(workspaceId);
  const urlControls = useDocumentUrlControls();
  const isDocumentRoute = /^\/documents\/?$/.test(window.location.pathname);
  return {
    ...(isDocumentRoute ? urlControls : localControls),
    onPageChange: isDocumentRoute
      ? urlControls.onPageChange
      : localControls.setPage,
  };
}

/**
 * Renders workspace PDF selection and server-driven persisted metadata.
 *
 * @remarks
 * Upload and download are separate operations; collection requests remain
 * retryable and scoped to the active workspace.
 *
 * @param props - Workspace identity, port and caller-owned search state.
 *
 * @returns The document library page.
 *
 */
export function DocumentsPage(props: DocumentsPageProps) {
  const controls = useDocumentControls(props.workspaceId);
  const query = createDocumentListQuery({
    search: props.search,
    sizeRange: controls.sizeRange,
    sortOrder: controls.sortOrder,
    page: controls.page,
    pageSize: controls.pageSize,
  });
  const library = useDocumentLibrary(props.workspaceId, props.documents, query);
  useSyncDocumentPage(library.list.data?.page, controls.page, controls.setPage);
  const { t } = useNexSignVaultTranslation();
  return (
    <div className="page-content workspace-collection-page">
      <PageHeader
        title={t("secondary:documents.title")}
        description={t("secondary:documents.libraryDescription")}
      />
      <DocumentUpload library={library} />
      <DocumentCollection
        key={props.workspaceId}
        library={library}
        onPageChange={controls.onPageChange}
        onPageSizeChange={(nextPageSize) => {
          controls.setPageSize(nextPageSize);
          controls.setPage(1);
        }}
        onSearch={(value) => {
          props.onSearch(value);
          controls.setPage(1);
        }}
        onSizeRangeChange={(value) => {
          controls.setSizeRange(value);
          controls.setPage(1);
        }}
        onSortOrderChange={(value) => {
          controls.setSortOrder(value);
          controls.setPage(1);
        }}
        page={controls.page}
        pageSize={controls.pageSize}
        search={props.search}
        sizeRange={controls.sizeRange}
        sortOrder={controls.sortOrder}
      />
    </div>
  );
}
