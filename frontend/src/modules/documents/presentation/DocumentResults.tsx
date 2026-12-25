import { EmptyState } from "@nex-ui/react";
import { useRef, useState, type RefObject } from "react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import {
  DocumentDeleteConfirmation,
  type DocumentDeleteRequest,
} from "@/modules/documents/presentation/DocumentDeleteConfirmation.js";
import { DocumentPagination } from "@/modules/documents/presentation/DocumentPagination.js";
import { DocumentRow } from "@/modules/documents/presentation/DocumentRow.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";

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
  "items" | "hasFilter" | "library"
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
  "items" | "hasFilter" | "library"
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
        items={items}
        library={library}
        onDelete={(item, triggerRef) => {
          setDeleteRequest({ item, returnFocusRef: triggerRef });
          setShouldReturnToCollection(false);
          setDeleteOpen(true);
        }}
      />
      <DocumentDeleteConfirmation
        loading={library.remove.isPending}
        onConfirm={(documentId) => {
          library.remove.mutate(documentId, {
            onSuccess: () => {
              setShouldReturnToCollection(true);
              setDeleteOpen(false);
            },
          });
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
  library,
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: DocumentResultsProps) {
  const collectionRef = useRef<HTMLDivElement>(null);
  const hasPageNavigation = totalItems > 0;
  return (
    <>
      <DocumentDeleteFlow
        collectionRef={collectionRef}
        hasFilter={hasFilter}
        items={items}
        library={library}
      />
      {hasPageNavigation && (
        <DocumentPagination
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
        />
      )}
    </>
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
  library,
  collectionRef,
  onDelete,
}: DocumentCollectionListProps) {
  const { t } = useNexSignVaultTranslation();
  const hasItems = items.length > 0;
  return (
    <div
      aria-label={t(DOCUMENTS_PLURAL_KEY)}
      className="secondary-list"
      ref={collectionRef}
      role="region"
      tabIndex={-1}
    >
      {hasItems ? (
        items.map((item) => (
          <DocumentRow
            item={item}
            key={item.id}
            library={library}
            onDelete={onDelete}
          />
        ))
      ) : (
        <EmptyState
          title={
            hasFilter
              ? t("secondary:emptyTitle")
              : t("secondary:documents.empty")
          }
          detail={
            hasFilter
              ? t("secondary:documents.noMatches")
              : t("secondary:documents.emptyDetail")
          }
        />
      )}
    </div>
  );
}
