import { useRef, useState, type RefObject } from "react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import {
  DocumentDeleteConfirmation,
  type DocumentDeleteRequest,
} from "@/modules/documents/presentation/DocumentDeleteConfirmation.js";
import { DocumentPagination } from "@/modules/documents/presentation/DocumentPagination.js";
import { DocumentTable } from "@/modules/documents/presentation/DocumentTable.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";
import { CollectionPaginationPlaceholder } from "@/shared/components/CollectionPaginationPlaceholder.js";

/**
 * Shared query and mutation state for one document collection instance.
 *
 * @remarks
 * All result actions use the same workspace-scoped HTTP port.
 *
 */
type Library = ReturnType<typeof useDocumentLibrary>;

/**
 * Translation key for the document collection's plural label.
 *
 * @remarks
 * It names the stable region used after a row action removes its target.
 *
 */
const DOCUMENTS_PLURAL_KEY = "secondary:documents.plural";

/**
 * Props for a filtered, sorted document result collection.
 *
 * @remarks
 * Pagination state is local and resets when the keyed result composition changes.
 *
 */
interface DocumentResultsProps {
  /**
   * Full filtered and sorted collection before page slicing.
   *
   * @remarks
   * The matching total remains available to the pagination controls.
   *
   */
  readonly items: readonly DocumentMetadata[];
  /**
   * Whether the initial document page is still loading.
   *
   * @remarks
   * Loading keeps the results wrapper and reserves pagination geometry while
   * only the table body and navigation controls are pending.
   *
   */
  readonly isLoading: boolean;
  /**
   * Whether cached document rows are revalidating in the background.
   *
   * @remarks
   * The table region stays visible and exposes busy state without replacing
   * current rows with placeholders.
   *
   */
  readonly isFetching: boolean;
  /**
   * One-based server page currently requested.
   *
   * @remarks
   * The server controls whether the requested page exists.
   *
   */
  readonly page: number;
  /**
   * Number of records requested for the server page.
   *
   * @remarks
   * The value also identifies the pagination size selector.
   *
   */
  readonly pageSize: number;
  /**
   * Total matching records reported by the server.
   *
   * @remarks
   * Navigation uses this count independently of visible rows.
   *
   */
  readonly totalItems: number;
  /**
   * Requests a different server page.
   *
   * @remarks
   * The parent updates the active collection query.
   *
   */
  readonly onPageChange: (page: number) => void;
  /**
   * Requests a page size and restarts server pagination.
   *
   * @remarks
   * Page state returns to one after this callback.
   *
   */
  readonly onPageSizeChange: (pageSize: number) => void;
  /**
   * Whether search or size filtering is active.
   *
   * @remarks
   * Active filters select the no-matches empty-state copy.
   *
   */
  readonly hasFilter: boolean;
  /**
   * Shared document query and mutation state.
   *
   * @remarks
   * Rows and feedback use the same operation instances.
   *
   */
  readonly library: Library;
}

/**
 * Props for the stable, focusable document collection region.
 *
 * @remarks
 * Deletion focus returns to the row action or the persistent region.
 *
 */
interface DocumentCollectionListProps extends Pick<
  DocumentResultsProps,
  "items" | "hasFilter" | "library" | "isLoading" | "isFetching"
> {
  /**
   * Stable region focused when a deleted row no longer exists.
   *
   * @remarks
   * The list stays mounted after a successful collection refresh.
   *
   */
  readonly collectionRef: RefObject<HTMLDivElement>;
  /**
   * Opens confirmation while retaining the invoking action as a focus target.
   *
   * @remarks
   * The confirmation owns focus restoration when cancelled.
   *
   */
  readonly onDelete: (
    item: DocumentMetadata,
    triggerRef: RefObject<HTMLButtonElement>,
  ) => void;
}

/**
 * Props for the collection rows and their associated delete dialog.
 *
 * @remarks
 * Keeping deletion state with the rows preserves the invoking action reference.
 *
 */
interface DocumentDeleteFlowProps extends Pick<
  DocumentResultsProps,
  "items" | "hasFilter" | "library" | "isLoading" | "isFetching"
> {
  /**
   * Persistent region used as a fallback focus target after row removal.
   *
   * @remarks
   * It remains mounted while the current page changes.
   *
   */
  readonly collectionRef: RefObject<HTMLDivElement>;
}

/**
 * Inputs for the delete confirmation dialog bound to a collection.
 *
 * @remarks
 * The flow owns confirmation visibility while this dialog performs mutation
 * calls and reports lifecycle events.
 *
 */
interface DocumentDeleteDialogProps {
  /**
   * Shared document query and mutation state.
   *
   * @remarks
   * Pending deletion state drives the confirmation loading indicator.
   *
   */
  readonly library: Library;
  /**
   * Document and trigger selected for deletion.
   *
   * @remarks
   * A null request is shown while the dialog exits.
   *
   */
  readonly request: DocumentDeleteRequest | null;
  /**
   * Whether the confirmation dialog is visible.
   *
   * @remarks
   * Successful deletion closes the dialog after the row is removed.
   *
   */
  readonly open: boolean;
  /**
   * Element receiving focus when the confirmation closes.
   *
   * @remarks
   * It defaults to the invoking trigger or the collection region.
   *
   */
  readonly returnFocusRef: RefObject<HTMLElement>;
  /**
   * Reports that the server confirmed deletion.
   *
   * @remarks
   * The flow then moves focus to the stable collection region.
   *
   */
  readonly onConfirmed: () => void;
  /**
   * Clears the request after the exit motion completes.
   *
   * @remarks
   * The flow discards the deleted row request at this boundary.
   *
   */
  readonly onExitComplete: () => void;
  /**
   * Updates dialog visibility requests.
   *
   * @remarks
   * The confirmation controls dismiss through this setter.
   *
   */
  readonly onOpenChange: (open: boolean) => void;
}

/**
 * Renders the confirmation dialog for the selected document deletion.
 *
 * @remarks
 * The remove mutation only closes the dialog after server success.
 *
 * @param props - Mutation state, request and lifecycle callbacks.
 *
 * @returns The localized delete confirmation dialog.
 *
 */
function DocumentDeleteDialog(props: DocumentDeleteDialogProps) {
  return (
    <DocumentDeleteConfirmation
      loading={props.library.remove.isPending}
      onConfirm={(documentId) => {
        props.library.remove.mutate(documentId, {
          onSuccess: props.onConfirmed,
        });
      }}
      onExitComplete={props.onExitComplete}
      onOpenChange={props.onOpenChange}
      open={props.open}
      request={props.request}
      returnFocusRef={props.returnFocusRef}
    />
  );
}

/**
 * Keeps deletion confirmation state beside the stable collection focus target.
 *
 * @remarks
 * Successful deletion moves focus to the collection after the row is removed.
 *
 * @param props - Current page, mutation state and its focus destination.
 *
 * @param props.library - Document query and delete mutation.
 *
 * @param props.collectionRef - Focus destination after successful removal.
 *
 * @param props.isFetching - Whether cached rows revalidate in the background.
 *
 * @param props.isLoading - Whether the initial document page is loading.
 *
 * @param props.items - Current visible page of document metadata.
 *
 * @param props.hasFilter - Whether search or size filtering is active.
 *
 * @returns The localized delete confirmation lifecycle.
 *
 */
function DocumentDeleteFlow({
  library,
  collectionRef,
  items,
  hasFilter,
  isFetching,
  isLoading,
}: DocumentDeleteFlowProps) {
  const [deleteRequest, setDeleteRequest] =
    useState<DocumentDeleteRequest | null>(null);
  const [isDeleteOpen, setDeleteOpen] = useState(false);
  const [shouldReturnToCollection, setShouldReturnToCollection] =
    useState(false);
  const returnFocusRef = shouldReturnToCollection
    ? collectionRef
    : (deleteRequest?.returnFocusRef ?? collectionRef);
  return (
    <>
      <DocumentCollectionList
        collectionRef={collectionRef}
        hasFilter={hasFilter}
        isFetching={isFetching}
        isLoading={isLoading}
        items={items}
        library={library}
        onDelete={(item, triggerRef) => {
          setDeleteRequest({ item, returnFocusRef: triggerRef });
          setShouldReturnToCollection(false);
          setDeleteOpen(true);
        }}
      />
      <DocumentDeleteDialog
        library={library}
        onConfirmed={() => {
          setShouldReturnToCollection(true);
          setDeleteOpen(false);
        }}
        onExitComplete={() => {
          setDeleteRequest(null);
          setShouldReturnToCollection(false);
        }}
        onOpenChange={setDeleteOpen}
        open={isDeleteOpen}
        request={deleteRequest}
        returnFocusRef={returnFocusRef}
      />
    </>
  );
}

/**
 * Renders the filtered rows or the search-aware empty state.
 *
 * @remarks
 * Pagination state is server-owned; the result rows contain only the current page.
 *
 * @param props - Matching documents, filters and request state.
 *
 * @param props.items - Documents on the validated server page.
 *
 * @param props.isFetching - Whether cached rows revalidate in the background.
 *
 * @param props.isLoading - Whether the initial document page is loading.
 *
 * @param props.hasFilter - Whether a search or size filter is active.
 *
 * @param props.library - Shared query and document mutations.
 *
 * @param props.page - Current server page.
 *
 * @param props.pageSize - Current server page size.
 *
 * @param props.totalItems - Matching server result count.
 *
 * @param props.onPageChange - Requests a server page.
 *
 * @param props.onPageSizeChange - Requests a server page size.
 *
 * @returns The current document page, navigation and delete confirmation.
 *
 */
export function DocumentResults({
  items,
  hasFilter,
  isFetching,
  isLoading,
  library,
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: DocumentResultsProps) {
  const collectionRef = useRef<HTMLDivElement>(null);
  const hasPageNavigation = totalItems > 0;
  const shouldShowPaginationPlaceholder = isLoading;
  const shouldShowPageNavigation = !isLoading && hasPageNavigation;
  return (
    <div className="entity-results">
      <DocumentDeleteFlow
        collectionRef={collectionRef}
        hasFilter={hasFilter}
        isFetching={isFetching}
        isLoading={isLoading}
        items={items}
        library={library}
      />
      {shouldShowPaginationPlaceholder && <CollectionPaginationPlaceholder />}
      {shouldShowPageNavigation && (
        <DocumentPagination
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
        />
      )}
    </div>
  );
}

/**
 * Renders a labeled collection of document rows or an explanatory empty state.
 *
 * @remarks
 * The region remains focusable as its paginated rows change.
 *
 * @param props - Current page, filter state, and row actions.
 *
 * @param props.items - Visible documents for the current page.
 *
 * @param props.isFetching - Whether cached rows revalidate in the background.
 *
 * @param props.isLoading - Whether the initial document page is loading.
 *
 * @param props.hasFilter - Whether a search or size filter is active.
 *
 * @param props.library - Shared document request state.
 *
 * @param props.collectionRef - Persistent collection focus target.
 *
 * @param props.onDelete - Opens confirmation for the selected item.
 *
 * @returns A labeled page of rows or its localized empty state.
 *
 */
function DocumentCollectionList({
  items,
  hasFilter,
  isFetching,
  isLoading,
  library,
  collectionRef,
  onDelete,
}: DocumentCollectionListProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <div
      aria-label={t(DOCUMENTS_PLURAL_KEY)}
      className="entity-table-region"
      ref={collectionRef}
      role="region"
      tabIndex={-1}
    >
      <DocumentTable
        hasFilter={hasFilter}
        isFetching={isFetching}
        isLoading={isLoading}
        items={items}
        library={library}
        onDelete={onDelete}
      />
    </div>
  );
}
