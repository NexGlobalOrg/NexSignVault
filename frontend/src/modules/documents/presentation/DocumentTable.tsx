import {
  DataTable,
  dataTableColumnAlignments,
  EmptyState,
  type DataTableColumn,
  type DataTableLoading,
} from "@nex-ui/react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { DocumentFileCell } from "@/modules/documents/presentation/DocumentFileCell.js";
import { DocumentPreview } from "@/modules/documents/presentation/DocumentPreview.js";
import { DocumentRowActions } from "@/modules/documents/presentation/DocumentRowActions.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";
import {
  formatDateTime,
  formatFileSize,
} from "@/shared/formatting/presentation-formatters.js";
import { useEffectiveTimeZone } from "@/shared/timezone/TimeZonePreferenceProvider.js";

import type { RefObject } from "react";

/**
 * Localized column heading keys shared by loaded and loading columns.
 *
 * @remarks
 * Sharing the keys keeps each skeleton heading aligned with its data column.
 *
 */
const DOCUMENT_COLUMN_KEYS = {
  actions: "secondary:documents.columnActions",
  created: "secondary:documents.metadataCreated",
  file: "secondary:documents.columnFile",
  size: "secondary:documents.columnSize",
} as const;

/**
 * Options used to build the document table columns.
 *
 * @remarks
 * Formatting and action callbacks are supplied once for all rows.
 *
 */
interface DocumentColumnOptions {
  /**
   * Workspace-scoped document operations.
   *
   * @remarks
   * Rows read download, preview, rename, duplicate and delete state here.
   *
   */
  readonly library: ReturnType<typeof useDocumentLibrary>;
  /**
   * Opens deletion confirmation with the invoking menu trigger.
   *
   * @remarks
   * The result table owns confirmation lifetime.
   *
   */
  readonly onDelete: (
    item: DocumentMetadata,
    returnFocusRef: RefObject<HTMLButtonElement>,
  ) => void;
  /**
   * Current application language for date and size formatting.
   *
   * @remarks
   * Intl formatters use this locale.
   *
   */
  readonly language: ReturnType<typeof useNexSignVaultTranslation>["language"];
  /**
   * Effective IANA timezone for timestamp presentation.
   *
   * @remarks It is explicit so the formatter never depends on host-local time.
   *
   */
  readonly timeZone: string;
  /**
   * Translator for localized headings and labels.
   *
   * @remarks
   * Column headings and cell text use this function.
   *
   */
  readonly t: ReturnType<typeof useNexSignVaultTranslation>["t"];
}

/**
 * Builds the contextual actions column for the document table.
 *
 * @remarks
 * Preview and row actions share the trailing cell for each document.
 *
 * @param library - Shared document operations and mutation state.
 *
 * @param onDelete - Opens deletion confirmation with the invoking trigger ref.
 *
 * @param t - Translator for localized headings and labels.
 *
 * @returns The document row actions column.
 *
 */
function createDocumentActionsColumn(
  library: ReturnType<typeof useDocumentLibrary>,
  onDelete: DocumentColumnOptions["onDelete"],
  t: DocumentColumnOptions["t"],
): DataTableColumn<DocumentMetadata> {
  return {
    alignment: dataTableColumnAlignments.action,
    header: <span className="sr-only">{t(DOCUMENT_COLUMN_KEYS.actions)}</span>,
    id: "actions",
    minWidth: "10rem",
    renderCell: (item) => (
      <div className="workspace-collection-actions entity-row-actions">
        <DocumentPreview documents={library.documents} item={item} />
        <DocumentRowActions library={library} item={item} onDelete={onDelete} />
      </div>
    ),
  };
}

/**
 * Builds the correct localized empty state for current document filters.
 *
 * @remarks Filtered results use the no-match message; unfiltered results explain upload.
 *
 * @param hasFilter - Whether an active filter narrows the server collection.
 *
 * @param t - Translator for the owned document copy.
 *
 * @returns Empty state appropriate for the current list context.
 *
 */
function createDocumentEmptyState(
  hasFilter: boolean,
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
) {
  const titleKey = hasFilter
    ? "secondary:emptyTitle"
    : "secondary:documents.empty";
  const detailKey = hasFilter
    ? "secondary:documents.noMatches"
    : "secondary:documents.emptyDetail";
  return <EmptyState title={t(titleKey)} detail={t(detailKey)} />;
}

/**
 * Builds the columns for the structured document listing table.
 *
 * @remarks
 * Headers carry the labels once; cells contain only user-facing values and
 * contextual controls.
 *
 * @param options - Formatting locale, translator, operations and delete callback.
 *
 * @returns Typed columns for the document table.
 *
 */
function createDocumentColumns(
  options: DocumentColumnOptions,
): readonly DataTableColumn<DocumentMetadata>[] {
  const { language, library, onDelete, t, timeZone } = options;
  return [
    {
      alignment: dataTableColumnAlignments.default,
      header: t(DOCUMENT_COLUMN_KEYS.file),
      id: "file",
      maxWidth: "24rem",
      minWidth: "14rem",
      renderCell: (item) => (
        <DocumentFileCell download={library.download} item={item} />
      ),
    },
    {
      alignment: dataTableColumnAlignments.number,
      header: t(DOCUMENT_COLUMN_KEYS.size),
      id: "size",
      minWidth: "7rem",
      renderCell: (item) => (
        <span className="document-size-cell">
          {formatFileSize(item.size, language, t)}
        </span>
      ),
    },
    {
      alignment: dataTableColumnAlignments.date,
      header: t(DOCUMENT_COLUMN_KEYS.created),
      id: "created",
      minWidth: "11rem",
      renderCell: (item) => (
        <time dateTime={item.createdAt}>
          {formatDateTime(item.createdAt, language, timeZone)}
        </time>
      ),
    },
    createDocumentActionsColumn(library, onDelete, t),
  ];
}

/**
 * Builds placeholder geometry for the loaded document table columns.
 *
 * @remarks
 * Column identifiers, headings, widths, and alignment stay owned by the real
 * table columns; this list supplies only the decorative cell shapes.
 *
 * @param t - Translator for localized column headings.
 *
 * @returns Loading column descriptors aligned with the document columns.
 *
 */
function createDocumentLoadingColumns(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
): DataTableLoading["columns"] {
  return [
    {
      alignment: dataTableColumnAlignments.default,
      id: "file",
      label: t(DOCUMENT_COLUMN_KEYS.file),
      placeholderWidth: "10rem",
      shape: "avatar-text",
    },
    {
      alignment: dataTableColumnAlignments.number,
      id: "size",
      label: t(DOCUMENT_COLUMN_KEYS.size),
      placeholderWidth: "4rem",
      shape: "text",
    },
    {
      alignment: dataTableColumnAlignments.date,
      id: "created",
      label: t(DOCUMENT_COLUMN_KEYS.created),
      placeholderWidth: "8rem",
      shape: "text",
    },
    {
      alignment: dataTableColumnAlignments.action,
      headerVisuallyHidden: true,
      id: "actions",
      label: t(DOCUMENT_COLUMN_KEYS.actions),
      shape: "action",
    },
  ];
}

/**
 * Inputs for the structured document collection table.
 *
 * @remarks
 * Empty states come from the active filter state; mutation state stays shared.
 *
 */
interface DocumentTableProps {
  /**
   * Documents on the current validated server page.
   *
   * @remarks
   * Rows are not filtered or sorted locally.
   *
   */
  readonly items: readonly DocumentMetadata[];
  /**
   * Whether the initial document page is still loading.
   *
   * @remarks
   * Loading replaces only the table body while preserving the same wrapper
   * and column structure.
   *
   */
  readonly isLoading: boolean;
  /**
   * Whether cached document rows are being revalidated in the background.
   *
   * @remarks
   * Existing rows remain visible while the table region exposes busy state.
   *
   */
  readonly isFetching: boolean;
  /**
   * Whether search or size filtering is active.
   *
   * @remarks
   * Active filters select no-match copy.
   *
   */
  readonly hasFilter: boolean;
  /**
   * Shared document query and mutation state.
   *
   * @remarks
   * Row actions use these operation instances.
   *
   */
  readonly library: ReturnType<typeof useDocumentLibrary>;
  /**
   * Opens deletion confirmation for one document row.
   *
   * @remarks
   * The invoking trigger is retained for focus restoration.
   *
   */
  readonly onDelete: (
    item: DocumentMetadata,
    returnFocusRef: RefObject<HTMLButtonElement>,
  ) => void;
}

/**
 * Renders the document collection as a scan-friendly structured table.
 *
 * @remarks
 * File names truncate within their column while full text remains accessible;
 * secondary actions and preview stay in the row action cell.
 *
 * @param props - Current page rows, filter state, library and delete callback.
 *
 * @param props.hasFilter - Whether active search or size filter copy is used.
 *
 * @param props.isFetching - Whether cached rows revalidate in the background.
 *
 * @param props.isLoading - Whether the initial document page is loading.
 *
 * @param props.items - Document metadata rows on the current server page.
 *
 * @param props.library - Shared document operations and mutation state.
 *
 * @param props.onDelete - Opens deletion confirmation for one document row.
 *
 * @returns The semantic document table or its localized empty state.
 *
 */
export function DocumentTable({
  hasFilter,
  isFetching,
  isLoading,
  items,
  library,
  onDelete,
}: DocumentTableProps) {
  const { t, language } = useNexSignVaultTranslation();
  const { zone } = useEffectiveTimeZone();
  const columns = createDocumentColumns({
    language,
    library,
    onDelete,
    t,
    timeZone: zone,
  });
  const emptyState = createDocumentEmptyState(hasFilter, t);
  const loadingProps = isLoading
    ? {
        loading: {
          columns: createDocumentLoadingColumns(t),
          label: t("secondary:documents.loading"),
          rows: 4,
        },
      }
    : {};
  return (
    <DataTable
      animateBodyOnMount
      columns={columns}
      emptyState={emptyState}
      getRowId={(item) => item.id}
      isFetching={isFetching && !isLoading}
      label={t("secondary:documents.title")}
      {...loadingProps}
      rows={isLoading ? [] : items}
      tableClassName="entity-listing-table"
    />
  );
}
