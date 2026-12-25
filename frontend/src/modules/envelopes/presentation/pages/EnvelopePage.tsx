import {
  Button,
  EmptyState,
  PageHeader,
  Skeleton,
  type DataTableSort,
} from "@nex-ui/react";
import { useEffect, useRef } from "react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { EnvelopeListToolbar } from "@/modules/envelopes/presentation/components/EnvelopeListToolbar.js";
import { EnvelopeResultPagination } from "@/modules/envelopes/presentation/components/EnvelopePagination.js";
import { EnvelopeTable } from "@/modules/envelopes/presentation/components/EnvelopeTable.js";
import {
  type Envelope,
  type EnvelopeDisplayStatus,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/models/envelope.js";
import { PageFooter } from "@/shared/components/PageFooter.js";

/**
 * Row estimate used before the listing has received a nonempty result.
 *
 * @remarks
 * Later loading states reuse the most recent known row count instead.
 *
 */
const INITIAL_SKELETON_ROW_COUNT = 4;

/**
 * Describes envelope listing state and callbacks.
 *
 * @remarks
 * The parent supplies the displayed collection and search and filter state.
 *
 */
interface EnvelopePageProps {
  /**
   * Envelopes to display.
   *
   * @remarks
   * The page displays the supplied collection without filtering it.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Whether the current query has not received data yet.
   *
   * @remarks
   * The results region presents placeholders until data becomes available.
   *
   */
  readonly isPending: boolean;
  /**
   * Indicates that a background collection refresh is active.
   *
   * @remarks
   * Existing rows remain visible while the API refreshes the collection.
   *
   */
  readonly isFetching: boolean;
  /**
   * Whether the current query key has validated server data.
   *
   * @remarks
   * Cached data is preserved while a background request is pending or fails.
   *
   */
  readonly hasData: boolean;
  /**
   * Current search query.
   *
   * @remarks
   * The parent owns and updates this text.
   *
   */
  readonly search: string;
  /**
   * Whether typed search text is waiting for its debounced server query.
   *
   * @remarks
   * Includes the active request for a nonempty search.
   *
   */
  readonly isSearchPending: boolean;
  /**
   * Callback updating the search query.
   *
   * @remarks
   * The search control passes its current text.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Selected envelope filter.
   *
   * @remarks
   * The corresponding filter button exposes its pressed state.
   *
   */
  readonly filter: EnvelopeFilter | null;
  /**
   * Callback updating the selected filter.
   *
   * @remarks
   * Filter controls pass the chosen value.
   *
   */
  readonly onFilter: (value: EnvelopeFilter) => void;
  /**
   * Lifecycle status values currently applied to the remote query.
   *
   * @remarks
   * The toolbar renders these values as editable chips and checkbox state.
   *
   */
  readonly statuses: readonly EnvelopeDisplayStatus[];
  /**
   * Commits the complete selection from the advanced status filter.
   *
   * @remarks
   * The parent translates these display values to the canonical list query.
   *
   */
  readonly onApplyStatusFilters: (
    statuses: readonly EnvelopeDisplayStatus[],
  ) => void;
  /**
   * Requests a different page from the canonical API.
   *
   * @remarks
   * Page numbers use the API's one-based indexing.
   *
   */
  readonly onPageChange: (page: number) => void;
  /**
   * Current server-requested page.
   *
   * @remarks
   * The pagination controls display this value.
   *
   */
  readonly page: number;
  /**
   * Current number of matching envelopes requested per page.
   *
   * @remarks
   * The pagination control displays the server-requested value.
   *
   */
  readonly pageSize: number;
  /**
   * Available page sizes in the intended selection order.
   *
   * @remarks
   * The pagination selector preserves the supplied option order.
   *
   */
  readonly pageSizeOptions: readonly number[];
  /**
   * Requests a new page size.
   *
   * @remarks
   * The parent restarts the server query from the first page.
   *
   */
  readonly onPageSizeChange: (pageSize: number) => void;
  /**
   * Current server-side field and direction.
   *
   * @remarks
   * Sort state is shown on the corresponding sortable table heading.
   *
   */
  readonly sort: DataTableSort;
  /**
   * Requests a new server-side sort.
   *
   * @remarks
   * The parent updates query state instead of reordering local rows.
   *
   */
  readonly onSortChange: (sort: DataTableSort) => void;
  /**
   * Total number of items matching the server-side query.
   *
   * @remarks
   * This can exceed the number of items on the current page.
   *
   */
  readonly totalItems: number;
  /**
   * Callback requesting a new envelope.
   *
   * @remarks
   * The create button invokes this callback.
   *
   */
  readonly onNew: () => void;
  /**
   * Callback opening an envelope.
   *
   * @remarks
   * The table passes the selected entry.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
}

/**
 * Renders the envelope listing heading.
 *
 * @remarks
 * The primary control requests envelope creation.
 *
 * @param root0 - Heading properties.
 *
 * @param root0.onNew - Envelope creation callback.
 *
 * @returns The rendered listing elements.
 *
 */
function EnvelopePageHeader({
  onNew,
}: {
  /**
   * Callback requesting a new envelope.
   *
   * @remarks
   * The create button invokes this callback.
   *
   */
  readonly onNew: () => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <PageHeader
      actions={
        <Button onClick={onNew} variant="primary">
          {t("envelopes:envelope.list.create")}
        </Button>
      }
      className="page-heading"
      eyebrow={t("envelopes:envelope.list.eyebrow")}
      title={t("envelopes:envelope.list.title")}
      description={t("envelopes:envelope.list.description")}
    />
  );
}

/**
 * Renders the envelope count summary.
 *
 * @remarks
 * The count is interpolated into localized text.
 *
 * @param root0 - Summary properties.
 *
 * @param root0.count - Number of displayed envelopes.
 *
 * @param root0.hasData - Whether the current collection key has loaded data.
 *
 * @param root0.isPending - Whether the initial collection request is pending.
 *
 * @returns The rendered listing elements.
 *
 */
function EnvelopeSummary({
  count,
  hasData,
  isPending,
}: {
  /**
   * Number of displayed envelopes.
   *
   * @remarks
   * Shown in the listing summary or pagination.
   *
   */
  readonly count: number;
  /**
   * Indicates that the current collection key has loaded server data.
   *
   * @remarks
   * The summary is omitted after an initial request fails.
   *
   */
  readonly hasData: boolean;
  /**
   * Whether the current query has not received data yet.
   *
   * @remarks
   * A placeholder replaces the count rather than presenting a false zero.
   *
   */
  readonly isPending: boolean;
}) {
  const { t } = useNexSignVaultTranslation();

  if (isPending) {
    return (
      <div aria-hidden="true" className="list-summary">
        <Skeleton height="0.75rem" width="8rem" />
      </div>
    );
  }

  if (!hasData) {
    return null;
  }

  return (
    <div className="list-summary">
      <span>{t("envelopes:envelope.list.found", { count })}</span>
    </div>
  );
}

/**
 * Renders an empty listing message.
 *
 * @remarks
 * The text differs depending on whether a search query is present.
 *
 * @param root0 - Empty state properties.
 *
 * @param root0.hasSearch - Whether a query is present.
 *
 * @returns The rendered listing elements.
 *
 */
function EmptyEnvelopeList({
  hasSearch,
}: {
  /**
   * Whether the current search query is nonempty.
   *
   * @remarks
   * Selects the empty-state copy.
   *
   */
  readonly hasSearch: boolean;
}) {
  const { t } = useNexSignVaultTranslation();
  const title = hasSearch
    ? t("envelopes:envelope.list.noResults")
    : t("envelopes:envelope.list.noEnvelopes");
  const detail = hasSearch
    ? t("envelopes:envelope.list.searchHint")
    : t("envelopes:envelope.list.createHint");

  return (
    <EmptyState className="nexMotionReveal" detail={detail} title={title} />
  );
}

/**
 * Renders the envelope table or its settled empty state.
 *
 * @remarks
 * Empty feedback is shown only after the current query has server data and is
 * no longer pending; cached rows remain visible during background refreshes.
 *
 * @param props - Query data, search context, and table actions.
 *
 * @returns The table and, when appropriate, localized empty-state feedback.
 *
 */
function EnvelopeResultContent(
  props: Pick<
    EnvelopePageProps,
    | "envelopes"
    | "hasData"
    | "search"
    | "onOpen"
    | "isPending"
    | "isFetching"
    | "pageSize"
    | "onSortChange"
    | "sort"
  >,
) {
  const lastRowCount = useRef(INITIAL_SKELETON_ROW_COUNT);
  const { envelopes, hasData, pageSize } = props;
  useEffect(() => {
    if (hasData) {
      const hasRows = envelopes.length > 0;
      lastRowCount.current = hasRows
        ? envelopes.length
        : INITIAL_SKELETON_ROW_COUNT;
    }
  }, [envelopes.length, hasData]);
  const hasEnvelopes = props.envelopes.length > 0;
  const canShowResults = props.hasData && !props.isPending;
  const shouldShowEmptyState = !hasEnvelopes && canShowResults;

  return (
    <>
      <EnvelopeTable
        envelopes={props.envelopes}
        isFetching={props.isFetching}
        loading={props.isPending}
        onOpen={props.onOpen}
        onSortChange={props.onSortChange}
        skeletonRows={Math.min(lastRowCount.current, pageSize)}
        sort={props.sort}
      />
      {shouldShowEmptyState && (
        <EmptyEnvelopeList hasSearch={props.search.length > 0} />
      )}
    </>
  );
}

/**
 * Renders the table, empty state, and pagination.
 *
 * @remarks
 * The empty-state copy reflects whether search text is present.
 *
 * @param props - Listing state and callbacks.
 *
 * @returns The rendered listing elements.
 *
 */
function EnvelopeResults(props: EnvelopePageProps) {
  const {
    envelopes,
    hasData,
    search,
    onOpen,
    isPending,
    isFetching,
    onPageChange,
    onPageSizeChange,
    onSortChange,
    page,
    pageSize,
    pageSizeOptions,
    sort,
    totalItems,
  } = props;

  return (
    <>
      <EnvelopeResultContent
        envelopes={envelopes}
        hasData={hasData}
        search={search}
        isFetching={isFetching}
        isPending={isPending}
        onOpen={onOpen}
        onSortChange={onSortChange}
        pageSize={pageSize}
        sort={sort}
      />
      <EnvelopeResultPagination
        hasData={hasData}
        isPending={isPending}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        page={page}
        pageSize={pageSize}
        pageSizeOptions={pageSizeOptions}
        totalItems={totalItems}
      />
    </>
  );
}

/**
 * Renders the envelope listing page.
 *
 * @remarks
 * The parent supplies the collection and owns filtering and search state.
 *
 * @param props - Listing state and callbacks.
 *
 * @returns The rendered listing elements.
 *
 */
export function EnvelopePage(props: EnvelopePageProps) {
  const shouldShowSearchProgress = props.isSearchPending && !props.isPending;

  return (
    <div className="page-content listing-page">
      <EnvelopePageHeader onNew={props.onNew} />
      <EnvelopeSummary
        count={props.totalItems}
        hasData={props.hasData}
        isPending={props.isPending}
      />
      <section className="panel envelope-list-panel">
        <EnvelopeListToolbar
          filter={props.filter}
          isSearching={shouldShowSearchProgress}
          statuses={props.statuses}
          onApplyStatusFilters={props.onApplyStatusFilters}
          onFilter={props.onFilter}
          onSearch={props.onSearch}
          search={props.search}
        />
        <EnvelopeResults {...props} />
      </section>
      <PageFooter detailKey="envelopes:envelope.list.footer" />
    </div>
  );
}
