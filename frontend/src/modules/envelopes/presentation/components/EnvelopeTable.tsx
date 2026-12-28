import {
  Button,
  DataTable,
  dataTableColumnAlignments,
  dataTableColumnMinWidths,
  Icon,
  IconButton,
  type DataTableColumn,
  type DataTableLoading,
  type DataTableSort,
  type SkeletonTableColumn,
} from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { StatusBadge } from "@/modules/envelopes/presentation/components/StatusBadge.js";
import type { Envelope } from "@/modules/envelopes/presentation/models/envelope.js";

/**
 * Describes envelope records and remote-sort state for the collection table.
 *
 * @remarks
 * The parent supplies server-owned rows and controls; the table only presents
 * them and forwards sorting or opening actions.
 *
 */
interface EnvelopeTableProps {
  /**
   * Envelopes returned for the requested page.
   *
   * @remarks
   * Empty-state messaging is handled by the enclosing page.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Opens the selected envelope from its document or action control.
   *
   * @remarks
   * Both available row actions forward the same selected record.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
  /**
   * Whether to use the compact table density.
   *
   * @remarks
   * Compact density is used only when the parent requests it.
   *
   */
  readonly compact?: boolean;
  /**
   * Whether the first page response is not yet available.
   *
   * @remarks
   * The table shows skeleton rows instead of an empty result while loading.
   *
   */
  readonly loading?: boolean;
  /**
   * Number of decorative rows used while the requested page is unavailable.
   *
   * @remarks
   * The caller may reuse a previous page's row count without retaining its data.
   *
   */
  readonly skeletonRows?: number;
  /**
   * Whether an existing page is being refreshed in the background.
   *
   * @remarks
   * Existing rows remain present during background activity.
   *
   */
  readonly isFetching?: boolean;
  /**
   * Currently applied server-side sort.
   *
   * @remarks
   * The table displays the active sort only when the parent provides it.
   *
   */
  readonly sort?: DataTableSort;
  /**
   * Requests a server-side sort change.
   *
   * @remarks
   * The parent updates the query rather than sorting these rows locally.
   *
   */
  readonly onSortChange?: (sort: DataTableSort) => void;
}

/**
 * Maps table columns to their localized heading translation keys.
 *
 * @remarks
 * Shared keys keep skeleton headings and data columns consistent.
 *
 */
const envelopeTableLabelKeys = {
  actions: "envelopes:envelope.table.actions",
  document: "envelopes:envelope.table.document",
  participant: "envelopes:envelope.table.participant",
  status: "envelopes:envelope.table.status",
  updated: "envelopes:envelope.table.updated",
  viewDocument: "envelopes:envelope.table.viewDocument",
} as const;

/**
 * Builds localized metadata for the table's initial loading state.
 *
 * @remarks
 * Skeleton columns mirror the semantic data columns without exposing controls.
 *
 * @param t - Translation function for the current interface language.
 *
 * @returns Inert column geometry and accessible labels for loading rows.
 *
 */
function createEnvelopeSkeletonColumns(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
): readonly SkeletonTableColumn[] {
  return [
    {
      alignment: dataTableColumnAlignments.resource,
      id: "document",
      label: t(envelopeTableLabelKeys.document),
      placeholderWidth: "8rem",
      shape: "avatar-text",
    },
    {
      alignment: dataTableColumnAlignments.person,
      id: "participant",
      label: t(envelopeTableLabelKeys.participant),
      placeholderWidth: "7rem",
    },
    {
      alignment: dataTableColumnAlignments.status,
      id: "status",
      label: t(envelopeTableLabelKeys.status),
      placeholderWidth: "5rem",
      shape: "badge",
    },
    {
      alignment: dataTableColumnAlignments.date,
      id: "updated",
      label: t(envelopeTableLabelKeys.updated),
      placeholderWidth: "5rem",
    },
    {
      alignment: dataTableColumnAlignments.action,
      headerVisuallyHidden: true,
      id: "actions",
      label: t(envelopeTableLabelKeys.actions),
      placeholderWidth: "1rem",
      shape: "action",
    },
  ];
}

/**
 * Builds the localized, interactive columns for envelope records.
 *
 * @remarks
 * Document and action cells both open the same envelope; sortable fields are
 * limited to columns supported by the list API.
 *
 * @param t - Translation function for the current interface language.
 *
 * @param onOpen - Callback opening the selected envelope.
 *
 * @returns Data columns with accessible headings and row actions.
 *
 */
function createEnvelopeDataColumns(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
  onOpen: (envelope: Envelope) => void,
): readonly DataTableColumn<Envelope>[] {
  return [
    createDocumentColumn(t, onOpen),
    createParticipantColumn(t),
    createStatusColumn(t),
    createUpdatedColumn(t),
    createActionsColumn(t, onOpen),
  ];
}

/**
 * Builds the document column with its primary open action.
 *
 * @remarks
 * The title and stable record identifier are displayed together.
 *
 * @param t - Translation function for the current interface language.
 *
 * @param onOpen - Callback opening the selected envelope.
 *
 * @returns A title column sortable by the canonical title field.
 *
 */
function createDocumentColumn(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
  onOpen: (envelope: Envelope) => void,
): DataTableColumn<Envelope> {
  return {
    alignment: dataTableColumnAlignments.resource,
    header: t(envelopeTableLabelKeys.document),
    id: "document",
    minWidth: dataTableColumnMinWidths.resource,
    renderCell: (envelope) => (
      <Button
        className="document-cell document-cell-button"
        contentLayout="custom"
        onClick={() => {
          onOpen(envelope);
        }}
        variant="ghost"
      >
        <span className="file-tile file-tile-small">
          <Icon name="file-text" size={16} />
        </span>
        <span>
          <strong>{envelope.title}</strong>
          <small>{envelope.id}</small>
        </span>
      </Button>
    ),
    sortKey: "title",
  };
}

/**
 * Builds the recipient column for one envelope row.
 *
 * @remarks
 * Initials and recipient name are presented as one participant cell.
 *
 * @param t - Translation function for the current interface language.
 *
 * @returns A non-sortable participant column.
 *
 */
function createParticipantColumn(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
): DataTableColumn<Envelope> {
  return {
    alignment: dataTableColumnAlignments.person,
    header: t(envelopeTableLabelKeys.participant),
    id: "participant",
    minWidth: dataTableColumnMinWidths.person,
    renderCell: (envelope) => (
      <div className="person-cell">
        <span className="person-avatar">{envelope.initials}</span>
        <span>{envelope.recipient}</span>
      </div>
    ),
  };
}

/**
 * Builds the lifecycle status column for one envelope row.
 *
 * @remarks
 * The shared badge maps stable display statuses to localized visual feedback.
 *
 * @param t - Translation function for the current interface language.
 *
 * @returns A non-sortable status column.
 *
 */
function createStatusColumn(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
): DataTableColumn<Envelope> {
  return {
    alignment: dataTableColumnAlignments.status,
    header: t(envelopeTableLabelKeys.status),
    id: "status",
    minWidth: dataTableColumnMinWidths.status,
    renderCell: (envelope) => <StatusBadge status={envelope.status} />,
  };
}

/**
 * Builds the last-updated column for one envelope row.
 *
 * @remarks
 * Its sort key matches the canonical timestamp field used by the API.
 *
 * @param t - Translation function for the current interface language.
 *
 * @returns A timestamp column sortable by the canonical updated-at field.
 *
 */
function createUpdatedColumn(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
): DataTableColumn<Envelope> {
  return {
    alignment: dataTableColumnAlignments.date,
    header: t(envelopeTableLabelKeys.updated),
    id: "updated",
    minWidth: dataTableColumnMinWidths.date,
    renderCell: (envelope) => (
      <span className="updated-cell">{envelope.updatedAt}</span>
    ),
    sortKey: "updatedAt",
  };
}

/**
 * Builds the accessible row-action column for viewing a document.
 *
 * @remarks
 * The icon-only action receives a localized label containing the document title.
 *
 * @param t - Translation function for the current interface language.
 *
 * @param onOpen - Callback opening the selected envelope.
 *
 * @returns A visually-hidden-heading action column.
 *
 */
function createActionsColumn(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
  onOpen: (envelope: Envelope) => void,
): DataTableColumn<Envelope> {
  return {
    alignment: dataTableColumnAlignments.action,
    header: (
      <span className="sr-only">{t(envelopeTableLabelKeys.actions)}</span>
    ),
    id: "actions",
    minWidth: dataTableColumnMinWidths.action,
    renderCell: (envelope) => (
      <IconButton
        label={t(envelopeTableLabelKeys.viewDocument, {
          title: envelope.title,
        })}
        className="row-more"
        icon="more-horizontal"
        onClick={() => {
          onOpen(envelope);
        }}
      />
    ),
  };
}

/**
 * Resolves the presentation class for the selected table density.
 *
 * @remarks
 * The default class keeps the shared table spacing; compact mode adds a modifier.
 *
 * @param compact - Whether the parent requests compact row density.
 *
 * @returns The base table class and optional compact modifier.
 *
 */
function getEnvelopeTableClassName(compact: boolean): string {
  const isCompactDensity = compact;

  return `table-wrap ${isCompactDensity ? "table-compact" : ""}`;
}

/**
 * Preserves optional server-sort controls when the parent supplies them.
 *
 * @remarks
 * Omitting either value leaves the DataTable's corresponding internal behavior
 * unchanged.
 *
 * @param sort - Optional active server-side sort value.
 *
 * @param onSortChange - Optional callback for requested sort changes.
 *
 * @returns Only sort props that the parent explicitly provided.
 *
 */
function getEnvelopeTableSortProps(
  sort: DataTableSort | undefined,
  onSortChange: ((sort: DataTableSort) => void) | undefined,
) {
  const hasSort = sort !== undefined;
  const hasSortChange = onSortChange !== undefined;

  return {
    ...(hasSort ? { sort } : {}),
    ...(hasSortChange ? { onSortChange } : {}),
  };
}

/**
 * Builds loading props only while the initial collection request is pending.
 *
 * @remarks
 * Background fetches keep existing rows visible and use DataTable's separate
 * fetching indicator instead of replacing their content with skeletons.
 *
 * @param loading - Whether the initial page response is not yet available.
 *
 * @param presentation - Localized status and decorative table geometry.
 *
 * @returns Loading metadata when needed, otherwise an empty prop object.
 *
 */
function getEnvelopeTableLoadingProps(
  loading: boolean,
  presentation: DataTableLoading,
) {
  const shouldShowLoading = loading;

  return shouldShowLoading
    ? {
        loading: presentation,
      }
    : {};
}

/**
 * Renders the envelope collection with remote sorting and accessible loading.
 *
 * @remarks
 * DataTable owns only table semantics; the parent owns query, sort, and records.
 * Settled empty results are represented by the surrounding page empty state.
 *
 * @param root0 - Envelopes, presentation options, and remote-sort callbacks.
 *
 * @param root0.compact - Whether the table uses compact row density.
 *
 * @param root0.envelopes - Records returned for the requested collection page.
 *
 * @param root0.isFetching - Whether the current page refreshes in the background.
 *
 * @param root0.loading - Whether the initial page response is still pending.
 *
 * @param root0.onOpen - Callback opening the selected record.
 *
 * @param root0.onSortChange - Callback requesting a server-side sort.
 *
 * @param root0.skeletonRows - Number of decorative loading rows.
 *
 * @param root0.sort - Current server-side sort field and direction.
 *
 * @returns The semantic table, an initial loading skeleton, or null when empty.
 *
 */
export function EnvelopeTable({
  compact = false,
  envelopes,
  isFetching = false,
  loading = false,
  onOpen,
  onSortChange,
  skeletonRows = 4,
  sort,
}: EnvelopeTableProps) {
  const { t } = useNexSignVaultTranslation();
  const columns = createEnvelopeDataColumns(t, onOpen);
  const skeletonColumns = createEnvelopeSkeletonColumns(t);
  const hasNoRows = envelopes.length === 0;
  const shouldHideEmptyTable = hasNoRows && !loading;

  if (shouldHideEmptyTable) {
    return null;
  }

  return (
    <DataTable
      animateBodyOnMount
      className={getEnvelopeTableClassName(compact)}
      columns={columns}
      getRowId={(envelope) => envelope.id}
      isFetching={isFetching}
      label={t("envelopes:envelope.list.tableLabel")}
      rows={envelopes}
      tableClassName="envelope-table"
      {...getEnvelopeTableSortProps(sort, onSortChange)}
      {...getEnvelopeTableLoadingProps(loading, {
        columns: skeletonColumns,
        label: t("common:app.loadingEnvelopes"),
        rows: skeletonRows,
      })}
    />
  );
}
