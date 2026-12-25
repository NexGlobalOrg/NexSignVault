import {
  AppSections,
  isSecondarySection,
  type SecondarySection,
  type Section,
} from "@/app/navigation.js";
import {
  Dashboard,
  SecondaryPage,
  type DashboardAttentionState,
} from "@/modules/dashboard/presentation/index.js";
import {
  EnvelopePage,
  type Envelope,
  type EnvelopeDisplayStatus,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/index.js";

import type { DataTableSort } from "@nex-ui/react";

/**
 * Describes application page state and callbacks.
 *
 * @remarks
 * The selected page receives the subset of these values it needs.
 *
 */
interface AppPageProps {
  /**
   * Given name from the authenticated current-session response.
   *
   * @remarks
   * The dashboard uses it only after the HTTP response is validated.
   *
   */
  readonly firstName?: string | undefined;
  /**
   * Workspace attention results and their independent request state.
   *
   * @remarks
   * The dashboard uses these instead of filtering the current list page.
   *
   */
  readonly attention: DashboardAttentionState;
  /**
   * Active section used to choose the page.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly section: Section;
  /**
   * Full display-ready envelope collection for the overview.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Whether the initial canonical envelope request is actively loading.
   *
   * @remarks
   * Pages use this state to avoid presenting an empty result during loading.
   *
   */
  readonly isPending: boolean;
  /**
   * Whether a background collection refresh is active.
   *
   * @remarks
   * Existing collection rows remain visible while this request is pending.
   *
   */
  readonly isFetching: boolean;
  /**
   * Whether the current collection key has validated server data.
   *
   * @remarks
   * Cached data remains available after a background refresh failure.
   *
   */
  readonly hasEnvelopeData: boolean;
  /**
   * Whether the input contains search text not yet reflected by its query.
   *
   * @remarks
   * The search indicator remains visible during the debounce and request.
   *
   */
  readonly isSearchPending: boolean;
  /**
   * Whether the canonical envelope query failed.
   *
   * @remarks
   * The shared status component presents a localized error and retry action.
   *
   */
  readonly isQueryError: boolean;
  /**
   * Current server-requested page.
   *
   * @remarks
   * Page numbers use the API's one-based indexing.
   *
   */
  readonly page: number;
  /**
   * Total number of items matching the server-side query.
   *
   * @remarks
   * This count is independent from the current page size.
   *
   */
  readonly totalItems: number;
  /**
   * Pending envelope count for the overview.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly pendingCount: number;
  /**
   * Completed envelope count for the overview.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly completedCount: number;
  /**
   * Draft envelope count for the overview.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly draftCount: number;
  /**
   * Current search text.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly search: string;
  /**
   * Selected envelope filter.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly activeFilter: EnvelopeFilter | null;
  /**
   * Lifecycle statuses currently applied to the remote query.
   *
   * @remarks
   * The listing shows these values as removable filter chips.
   *
   */
  readonly appliedStatuses: readonly EnvelopeDisplayStatus[];
  /**
   * Callback requesting envelope creation.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly onNew: () => void;
  /**
   * Callback opening a selected envelope.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
  /**
   * Callback requesting section navigation.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Callback updating search text.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Callback updating the envelope filter.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly onFilter: (filter: EnvelopeFilter) => void;
  /**
   * Applies a complete selection from the advanced status filter.
   *
   * @remarks
   * The app state synchronizes equivalent quick filters and resets pagination.
   *
   */
  readonly onApplyStatusFilters: (
    statuses: readonly EnvelopeDisplayStatus[],
  ) => void;
  /**
   * Requests another server page.
   *
   * @remarks
   * The application state updates the query-cache key.
   *
   */
  readonly onPageChange: (page: number) => void;
  /**
   * Current number of matching records requested per page.
   *
   * @remarks
   * The listing passes this value to the server-driven pagination control.
   *
   */
  readonly pageSize: number;
  /**
   * Available page sizes in the intended selection order.
   *
   * @remarks
   * The pagination control presents these options without reordering them.
   *
   */
  readonly pageSizeOptions: readonly number[];
  /**
   * Requests a different page size.
   *
   * @remarks
   * The state owner returns the collection to its first page.
   *
   */
  readonly onPageSizeChange: (pageSize: number) => void;
  /**
   * Current server-side collection sort.
   *
   * @remarks
   * The table uses it to mark the active sortable column and direction.
   *
   */
  readonly sort: DataTableSort;
  /**
   * Requests a different server-side sort.
   *
   * @remarks
   * The state owner updates the collection query and resets its page.
   *
   */
  readonly onSortChange: (sort: DataTableSort) => void;
  /**
   * Callback displaying a toast message.
   *
   * @remarks
   * The parent supplies this value to the page selector.
   *
   */
  readonly onToast: (message: string) => void;
}

/**
 * Renders the overview dashboard.
 *
 * @remarks
 * The dashboard receives the full envelope collection and counts.
 *
 * @param root0 - Application page properties.
 *
 * @param root0.envelopes - All envelopes.
 *
 * @param root0.attention - Filtered workspace attention results and total.
 *
 * @param root0.firstName - Session-provided first name for the greeting.
 *
 * @param root0.pendingCount - Pending envelope count.
 *
 * @param root0.completedCount - Completed envelope count.
 *
 * @param root0.draftCount - Draft envelope count.
 *
 * @param root0.isPending - Whether the current query has not received data.
 *
 * @param root0.hasEnvelopeData - Whether the current query has server data.
 *
 * @param root0.onNew - Envelope creation callback.
 *
 * @param root0.onNavigate - Navigation callback.
 *
 * @param root0.onFilter - Selects the envelope list's server-side filter.
 *
 * @param root0.onOpen - Envelope open callback.
 *
 * @returns The page element.
 *
 */
function OverviewPage({
  firstName,
  envelopes,
  attention,
  pendingCount,
  completedCount,
  draftCount,
  isPending,
  hasEnvelopeData,
  onNew,
  onNavigate,
  onFilter,
  onOpen,
}: AppPageProps) {
  /**
   * Opens the envelope list and selects the filter represented by a metric.
   *
   * @remarks
   * Navigation resets existing controls, so the requested filter is applied
   * afterwards and becomes part of the list's server query.
   *
   * @param filter - Status filter corresponding to the selected metric.
   *
   * @returns No value; navigation and filter callbacks are invoked.
   *
   */
  function navigateToMetric(filter: EnvelopeFilter): void {
    onNavigate(AppSections.Envelopes);
    onFilter(filter);
  }

  return (
    <Dashboard
      attention={attention}
      completedCount={completedCount}
      draftCount={draftCount}
      envelopes={envelopes}
      hasEnvelopeData={hasEnvelopeData}
      isEnvelopeDataLoading={isPending}
      firstName={firstName}
      onFilter={navigateToMetric}
      onNavigate={onNavigate}
      onNew={onNew}
      onOpen={onOpen}
      pendingCount={pendingCount}
    />
  );
}

/**
 * Renders the envelope listing.
 *
 * @remarks
 * The supplied collection is displayed with the current search and filter.
 *
 * @param root0 - Application page properties.
 *
 * @param root0.envelopes - Envelopes to display.
 *
 * @param root0.activeFilter - Selected filter.
 *
 * @param root0.search - Current search text.
 *
 * @param root0.isSearchPending - Whether the requested search is still pending.
 *
 * @param root0.hasEnvelopeData - Whether the current query has server data.
 *
 * @param root0.onPageChange - Callback requesting another API page.
 *
 * @param root0.isPending - Whether the current query has not received data.
 *
 * @param root0.onFilter - Filter change callback.
 *
 * @param root0.onNew - Envelope creation callback.
 *
 * @param root0.onOpen - Envelope open callback.
 *
 * @param root0.onSearch - Search change callback.
 *
 * @param root0.page - Current one-based server page.
 *
 * @param root0.onSortChange - Callback requesting a server-side sort.
 *
 * @param root0.sort - Current server-side sort field and direction.
 *
 * @param root0.onPageSizeChange - Callback requesting a new page size.
 *
 * @param root0.pageSizeOptions - Page sizes offered in display order.
 *
 * @param root0.pageSize - Current server-requested number of items per page.
 *
 * @param root0.onApplyStatusFilters - Callback applying all selected statuses.
 *
 * @param root0.appliedStatuses - Lifecycle statuses applied to the query.
 *
 * @param root0.isFetching - Whether the current collection query is refreshing.
 *
 * @param root0.totalItems - Total number of matching server items.
 *
 * @returns The page element.
 *
 */
function EnvelopeListingPage({
  envelopes,
  activeFilter,
  search,
  isPending,
  hasEnvelopeData,
  isSearchPending,
  onPageChange,
  onFilter,
  onNew,
  onOpen,
  onSearch,
  page,
  isFetching,
  appliedStatuses,
  onApplyStatusFilters,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  sort,
  onSortChange,
  totalItems,
}: AppPageProps) {
  return (
    <EnvelopePage
      envelopes={envelopes}
      filter={activeFilter}
      hasData={hasEnvelopeData}
      isFetching={isFetching}
      isPending={isPending}
      isSearchPending={isSearchPending}
      statuses={appliedStatuses}
      onApplyStatusFilters={onApplyStatusFilters}
      onFilter={onFilter}
      onNew={onNew}
      onOpen={onOpen}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onSortChange={onSortChange}
      onSearch={onSearch}
      page={page}
      pageSize={pageSize}
      pageSizeOptions={pageSizeOptions}
      sort={sort}
      search={search}
      totalItems={totalItems}
    />
  );
}

/**
 * Renders a secondary section.
 *
 * @remarks
 * Its back action navigates to the overview.
 *
 * @param root0 - Secondary page properties.
 *
 * @param root0.section - Secondary section to display.
 *
 * @param root0.onNavigate - Navigation callback.
 *
 * @param root0.onSearch - Search change callback.
 *
 * @param root0.onToast - Toast display callback.
 *
 * @param root0.search - Current search text.
 *
 * @returns The page element.
 *
 */
function SecondaryContentPage({
  section,
  onNavigate,
  onSearch,
  onToast,
  search,
}: Pick<AppPageProps, "onNavigate" | "onSearch" | "onToast" | "search"> & {
  /**
   * Identifies the secondary section.
   *
   * @remarks
   * This value selects the secondary page content.
   *
   */
  readonly section: SecondarySection;
}) {
  return (
    <SecondaryPage
      onBack={() => {
        onNavigate(AppSections.Overview);
      }}
      onSearch={onSearch}
      onToast={onToast}
      search={search}
      section={section}
    />
  );
}

/**
 * Selects the page for the active section.
 *
 * @remarks
 * The envelope listing receives filtered entries; an unmatched section renders nothing.
 *
 * @param props - Application page state and callbacks.
 *
 * @returns The selected page element, or null when no section matches.
 *
 */
export function AppPage(props: AppPageProps) {
  const section = props.section;
  const isOverview = section === AppSections.Overview;
  const isEnvelopeListing = section === AppSections.Envelopes;

  if (isOverview) {
    return <OverviewPage {...props} />;
  }

  if (isEnvelopeListing) {
    return <EnvelopeListingPage {...props} />;
  }

  const isSecondary = isSecondarySection(section);

  if (isSecondary) {
    return (
      <SecondaryContentPage
        onNavigate={props.onNavigate}
        onSearch={props.onSearch}
        onToast={props.onToast}
        search={props.search}
        section={section}
      />
    );
  }

  return null;
}
