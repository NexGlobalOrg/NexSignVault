import { Button, LoadingState, PageHeader, SkeletonList } from "@nex-ui/react";
import { useEffect, useState } from "react";

import type { ListDocumentsQuery } from "@nexsignvault/validation/documents";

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
   * Whether the most recent rename failed.
   *
   * @remarks
   * The editor remains open so the operation can be retried.
   *
   */
  readonly isRenameError: boolean;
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
  const isUploading = library.upload.isPending;
  const isDownloading = library.download.isPending;
  const isUploadError = library.upload.isError;
  const isDownloadError = library.download.isError;
  const isRenameError = library.rename.isError;
  const isRemoveError = library.remove.isError;
  const isListError = library.list.isError;
  return (
    <>
      {isUploading && (
        <LoadingState label={t("secondary:documents.uploading")} />
      )}
      {isDownloading && (
        <LoadingState label={t("secondary:documents.downloading")} />
      )}
      <DocumentCopyFeedback library={library} />
      <DocumentOperationErrors
        isDownloadError={isDownloadError}
        isRemoveError={isRemoveError}
        isRenameError={isRenameError}
        isUploadError={isUploadError}
        library={library}
      />
      {isListError && (
        <div>
          <DocumentError error={library.list.error} />
          <Button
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
 * @param props.isRenameError - Whether rename currently has an error.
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
  isRenameError,
  isRemoveError,
}: DocumentOperationErrorsProps) {
  return (
    <>
      {isUploadError && <DocumentError error={library.upload.error} />}
      {isDownloadError && <DocumentError error={library.download.error} />}
      {isRenameError && <DocumentError error={library.rename.error} />}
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
  const { t } = useNexSignVaultTranslation();
  const isDuplicating = library.duplicate.isPending;
  const isError = library.duplicate.isError;
  return (
    <>
      {isDuplicating && (
        <LoadingState label={t("secondary:documents.duplicating")} />
      )}
      {isError && <DocumentError error={library.duplicate.error} />}
    </>
  );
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
 * Reserves the document list while its first response is unavailable.
 *
 * @remarks
 * Placeholder rows are decorative and the region announces its loading state.
 *
 * @returns Noninteractive rows with a localized busy announcement.
 *
 */
function DocumentCollectionSkeleton() {
  const { t } = useNexSignVaultTranslation();
  return (
    <SkeletonList
      className="document-list-skeleton"
      label={t("secondary:documents.loading")}
      rows={4}
      trailing
    />
  );
}

/**
 * Filters and renders the loaded document collection.
 *
 * @remarks
 * Search and size filtering apply to the currently loaded workspace collection.
 *
 * @param root0 - Page state and document operations.
 *
 * @param root0.search - Search text owned by the application.
 *
 * @param root0.onSearch - Callback updating the search text.
 *
 * @param root0.library - Document query and mutation state.
 *
 * @param root0.sizeRange - Selected server-side size range.
 *
 * @param root0.sortOrder - Selected server-side sort order.
 *
 * @param root0.page - Current requested server page.
 *
 * @param root0.pageSize - Current requested page size.
 *
 * @param root0.onSizeRangeChange - Updates size range and resets pagination.
 *
 * @param root0.onSortOrderChange - Updates sort order and resets pagination.
 *
 * @param root0.onPageChange - Requests a server page.
 *
 * @param root0.onPageSizeChange - Updates page size and resets pagination.
 *
 * @returns The search toolbar and available document rows.
 *
 */
function DocumentCollection({
  search: searchText,
  onSearch,
  library,
  sizeRange,
  sortOrder,
  page,
  pageSize,
  onSizeRangeChange,
  onSortOrderChange,
  onPageChange,
  onPageSizeChange,
}: DocumentCollectionProps) {
  const { t } = useNexSignVaultTranslation();
  const collection = library.list.data;
  const isCollectionLoaded = collection !== undefined;
  const isInitialLoading = library.list.isLoading;
  const hasFilter = hasDocumentFilter(searchText, sizeRange);
  return (
    <>
      <DocumentCollectionToolbar
        count={collection?.totalItems ?? collection?.items.length ?? 0}
        hasListData={isCollectionLoaded}
        onSearch={onSearch}
        onSizeRangeChange={onSizeRangeChange}
        onSortOrderChange={onSortOrderChange}
        searchLabel={t("secondary:documents.search")}
        searchText={searchText}
        sizeRange={sizeRange}
        sortOrder={sortOrder}
      />
      <DocumentFeedback library={library} />
      {isInitialLoading && <DocumentCollectionSkeleton />}
      {isCollectionLoaded && (
        <DocumentResults
          items={collection.items}
          hasFilter={hasFilter}
          library={library}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          page={page}
          pageSize={pageSize}
          totalItems={collection.totalItems ?? collection.items.length}
        />
      )}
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
  const controls = useDocumentCollectionControls(props.workspaceId);
  const query = createDocumentListQuery({
    search: props.search,
    sizeRange: controls.sizeRange,
    sortOrder: controls.sortOrder,
    page: controls.page,
    pageSize: controls.pageSize,
  });
  const library = useDocumentLibrary(props.workspaceId, props.documents, query);
  const { t } = useNexSignVaultTranslation();
  return (
    <div className="page-content">
      <PageHeader
        title={t("secondary:documents.title")}
        eyebrow={t("secondary:documents.eyebrow")}
        description={t("secondary:documents.libraryDescription")}
      />
      <DocumentUpload library={library} />
      <DocumentCollection
        key={props.workspaceId}
        library={library}
        onPageChange={controls.setPage}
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
