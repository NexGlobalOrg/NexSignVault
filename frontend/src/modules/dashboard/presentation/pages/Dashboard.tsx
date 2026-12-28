import { Button, EmptyState, Icon, Skeleton } from "@nex-ui/react";

import { AppSections, type Section } from "@/app/navigation.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { dashboardDisplayConstants } from "@/modules/dashboard/data/dashboard-constants.js";
import { DashboardAttentionPanel } from "@/modules/dashboard/presentation/components/DashboardAttentionPanel.js";
import {
  DashboardHeading,
  DashboardMetrics,
} from "@/modules/dashboard/presentation/components/DashboardIntro.js";
import {
  EnvelopeTable,
  type Envelope,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/index.js";
import { PageFooter } from "@/shared/components/PageFooter.js";

/**
 * Maximum number of real envelope records shown in recent activity.
 *
 * @remarks
 * It keeps the dashboard panel compact without hiding collection data.
 *
 */
const RECENT_ACTIVITY_LIMIT = 3;
/**
 * Translation key for the dashboard empty-collection title.
 *
 * @remarks
 * It is shared by the recent and activity panels.
 *
 */
const EMPTY_TITLE_KEY = "dashboard:emptyTitle";
/**
 * Translation key for the dashboard empty-collection detail.
 *
 * @remarks
 * It is shared by the recent and activity panels.
 *
 */
const EMPTY_DETAIL_KEY = "dashboard:emptyDescription";

/**
 * Describes dashboard data and navigation callbacks.
 *
 * @remarks
 * The parent supplies envelope counts and actions.
 *
 */
interface DashboardProps {
  /**
   * Session-provided first name for the personalized greeting.
   *
   * @remarks
   * The greeting falls back to generic localized copy while data is unavailable.
   *
   */
  readonly firstName?: string | undefined;
  /**
   * Independently queried workspace attention records and total.
   *
   * @remarks
   * This state is not affected by the envelope listing's page or filters.
   *
   */
  readonly attention: DashboardAttentionState;
  /**
   * Envelope collection displayed by the dashboard.
   *
   * @remarks
   * The recent panel shows a limited prefix of this collection.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Count of pending envelopes.
   *
   * @remarks
   * Displayed in the metrics area.
   *
   */
  readonly pendingCount: number;
  /**
   * Count of completed envelopes.
   *
   * @remarks
   * Displayed in the metrics area.
   *
   */
  readonly completedCount: number;
  /**
   * Count of draft envelopes.
   *
   * @remarks
   * Displayed in the metrics area.
   *
   */
  readonly draftCount: number;
  /**
   * Whether the current query key has validated server data.
   *
   * @remarks
   * Cached collection values remain visible during background refresh.
   *
   */
  readonly hasEnvelopeData: boolean;
  /**
   * Whether the envelope collection is loading.
   *
   * @remarks
   * Empty-state messaging is withheld until the request completes.
   *
   */
  readonly isEnvelopeDataLoading: boolean;
  /**
   * Whether cached envelope data is revalidating in the background.
   *
   * @remarks
   * Existing values and rows remain visible while regions expose busy state.
   *
   */
  readonly isEnvelopeDataFetching: boolean;
  /**
   * Whether the envelope collection request failed.
   *
   * @remarks
   * Failure is shown by the page-level status instead of loading skeletons.
   *
   */
  readonly hasEnvelopeDataError: boolean;
  /**
   * Callback requesting a new envelope.
   *
   * @remarks
   * The heading and action strip invoke this callback.
   *
   */
  readonly onNew: () => void;
  /**
   * Callback requesting navigation to a section.
   *
   * @remarks
   * Dashboard navigation controls use this callback.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Opens the envelope list using the selected metric filter.
   *
   * @remarks
   * The application applies the filter after navigating to the list.
   *
   */
  readonly onFilter: (filter: EnvelopeFilter) => void;
  /**
   * Callback opening a selected envelope.
   *
   * @remarks
   * Envelope controls pass the selected entry.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
}

/**
 * Represents the dashboard's independently queried attention collection.
 *
 * @remarks
 * The application supplies the filtered page, full matching total and query
 * status; actions remain owned by the dashboard composition.
 *
 */
export type DashboardAttentionState = Omit<
  Parameters<typeof DashboardAttentionPanel>[0],
  "onNavigate" | "onOpen"
>;

/**
 * Renders recent envelopes and the attention panel.
 *
 * @remarks
 * The recent list is limited and displays an empty state when no envelopes exist.
 *
 * @param root0 - Panel properties.
 *
 * @param root0.envelopes - Envelope collection.
 *
 * @param root0.hasEnvelopeData - Whether a validated collection result exists.
 *
 * @param root0.isEnvelopeDataFetching - Whether cached envelope values revalidate.
 *
 * @param root0.attention - Workspace attention results and query state.
 *
 * @param root0.isEnvelopeDataLoading - Whether the API query is pending.
 *
 * @param root0.onNavigate - Section navigation callback.
 *
 * @param root0.onOpen - Envelope open callback.
 *
 * @returns The dashboard columns.
 *
 */
function DashboardPanels({
  envelopes,
  hasEnvelopeData,
  isEnvelopeDataFetching,
  isEnvelopeDataLoading,
  attention,
  onNavigate,
  onOpen,
}: {
  /**
   * Envelope collection displayed by the dashboard.
   *
   * @remarks
   * The recent panel shows a limited prefix of this collection.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Whether the collection has a previously validated result.
   *
   * @remarks
   * Panels retain cached content while a background request is active.
   *
   */
  readonly hasEnvelopeData: boolean;
  /**
   * Whether the envelope collection is pending.
   *
   * @remarks
   * The panel does not misrepresent pending data as an empty collection.
   *
   */
  readonly isEnvelopeDataLoading: boolean;
  /**
   * Whether cached envelope values are revalidating.
   *
   * @remarks
   * Cached rows stay visible while busy state updates.
   *
   */
  readonly isEnvelopeDataFetching: boolean;
  /**
   * Workspace attention results and their independent request state.
   *
   * @remarks
   * Results and totals do not depend on the recent envelope page.
   *
   */
  readonly attention: DashboardAttentionState;
  /**
   * Callback requesting navigation to a section.
   *
   * @remarks
   * Dashboard navigation controls use this callback.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Callback opening a selected envelope.
   *
   * @remarks
   * Envelope controls pass the selected entry.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
}) {
  return (
    <div className="dashboard-columns">
      <RecentEnvelopePanel
        envelopes={envelopes}
        hasEnvelopeData={hasEnvelopeData}
        isEnvelopeDataFetching={isEnvelopeDataFetching}
        isEnvelopeDataLoading={isEnvelopeDataLoading}
        onNavigate={onNavigate}
        onOpen={onOpen}
      />
      <DashboardAttentionPanel
        {...attention}
        onNavigate={onNavigate}
        onOpen={onOpen}
      />
    </div>
  );
}

/**
 * Renders recent envelopes and their empty state.
 *
 * @remarks
 * Empty copy reflects the last validated collection, including cached data
 * retained when a later refresh fails.
 *
 * @param root0 - Collection, query status, and interaction callbacks.
 *
 * @param root0.envelopes - Server-provided current envelope page.
 *
 * @param root0.hasEnvelopeData - Whether a validated collection result exists.
 *
 * @param root0.isEnvelopeDataLoading - Whether the collection is pending.
 *
 * @param root0.isEnvelopeDataFetching - Whether cached envelope values revalidate.
 *
 * @param root0.onNavigate - Callback that opens the envelope list page.
 *
 * @param root0.onOpen - Callback that opens an envelope detail.
 *
 * @returns The recent envelopes panel.
 *
 */
function RecentEnvelopePanel({
  envelopes,
  hasEnvelopeData,
  isEnvelopeDataFetching,
  isEnvelopeDataLoading,
  onNavigate,
  onOpen,
}: {
  /**
   * Envelope collection returned by the API.
   *
   * @remarks
   * The dashboard displays a limited prefix of this page.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Whether the collection has a previously validated result.
   *
   * @remarks
   * Cached empty results remain visible if a later refresh fails.
   *
   */
  readonly hasEnvelopeData: boolean;

  /**
   * Whether the collection request is pending.
   *
   * @remarks
   * Pending state is not represented as an empty collection.
   *
   */
  readonly isEnvelopeDataLoading: boolean;
  /**
   * Whether cached envelope rows are revalidating.
   *
   * @remarks
   * The table exposes busy state without replacing visible rows.
   *
   */
  readonly isEnvelopeDataFetching: boolean;

  /**
   * Opens the envelope list page.
   *
   * @remarks
   * The recent panel's view-all action invokes this callback.
   *
   */
  readonly onNavigate: (section: Section) => void;

  /**
   * Opens an envelope detail.
   *
   * @remarks
   * Table actions pass the selected view model.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
}) {
  const { t } = useNexSignVaultTranslation();
  const hasLoadedEmptyCollection = hasEnvelopeData && envelopes.length === 0;

  return (
    <section className="panel recent-panel">
      <RecentPanelHeader onNavigate={onNavigate} />
      <EnvelopeTable
        envelopes={envelopes.slice(
          0,
          dashboardDisplayConstants.recentEnvelopeCount,
        )}
        isFetching={isEnvelopeDataFetching && hasEnvelopeData}
        loading={isEnvelopeDataLoading && !hasEnvelopeData}
        onOpen={onOpen}
        compact
      />
      {hasLoadedEmptyCollection && (
        <EmptyState
          className="nexMotionReveal"
          title={t(EMPTY_TITLE_KEY)}
          detail={t(EMPTY_DETAIL_KEY)}
        />
      )}
    </section>
  );
}

/**
 * Renders the recent-envelope heading and its view-all navigation action.
 *
 * @remarks
 * The action selects the envelope section through the dashboard navigation
 * callback.
 *
 * @param root0 - Section-navigation properties.
 *
 * @param root0.onNavigate - Selects the requested application section.
 *
 * @returns The recent-envelope panel header.
 *
 */
function RecentPanelHeader({
  onNavigate,
}: Pick<Parameters<typeof RecentEnvelopePanel>[0], "onNavigate">) {
  const { t } = useNexSignVaultTranslation();

  return (
    <div className="panel-header">
      <div>
        <h2>{t("dashboard:recentTitle")}</h2>
        <p>{t("dashboard:recentDescription")}</p>
      </div>
      <Button
        className="subtle-link"
        contentLayout="custom"
        onClick={() => {
          onNavigate(AppSections.Envelopes);
        }}
        variant="ghost"
      >
        {t("dashboard:viewAll")} <Icon name="arrow-right" size={14} />
      </Button>
    </div>
  );
}

/**
 * Renders inert placeholder rows while recent activity loads.
 *
 * @remarks
 * Decorative placeholders reserve panel geometry and never expose controls.
 *
 * @returns The decorative activity loading rows.
 *
 */
function ActivityLoadingList() {
  const placeholderRows = [
    ...Array.from({ length: RECENT_ACTIVITY_LIMIT }).keys(),
  ];
  return (
    <div aria-hidden="true" className="activity-list">
      {placeholderRows.map((rowIndex) => (
        <div className="activity-item activity-item-placeholder" key={rowIndex}>
          <span className="activity-icon activity-neutral">
            <Skeleton height="0.875rem" width="0.875rem" />
          </span>
          <span className="activity-copy">
            <Skeleton height="0.75rem" width="55%" />
            <Skeleton height="0.625rem" width="75%" />
          </span>
          <Skeleton height="0.875rem" width="0.875rem" />
        </div>
      ))}
    </div>
  );
}

/**
 * Renders demonstration activity entries.
 *
 * @remarks
 * Its navigation controls open the envelope section.
 *
 * @returns The localized activity panel and its navigation controls.
 *
 */
interface ActivityPanelProps {
  /**
   * Current envelope records.
   *
   * @remarks
   * Entries are derived only from validated workspace metadata.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Whether a validated collection exists.
   *
   * @remarks
   * It prevents empty copy while the query is unresolved.
   *
   */
  readonly hasEnvelopeData: boolean;
  /**
   * Whether the envelope collection is loading.
   *
   * @remarks
   * Loading geometry reserves the recent-activity layout.
   *
   */
  readonly isEnvelopeDataLoading: boolean;
  /**
   * Whether cached activity entries are revalidating.
   *
   * @remarks
   * Cached entries remain visible while the panel exposes busy state.
   *
   */
  readonly isEnvelopeDataFetching: boolean;
  /**
   * Opens the selected envelope detail.
   *
   * @remarks
   * The callback receives the validated envelope record.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
}

/**
 * Renders one actionable recent envelope entry.
 *
 * @remarks
 * It uses the same Nex UI button contract as the dashboard collection.
 *
 * @param props - Envelope metadata and open callback.
 *
 * @param props.entry - Validated envelope displayed in the panel.
 *
 * @param props.onOpen - Opens the selected envelope detail.
 *
 * @returns A compact recent-activity button.
 *
 */
interface ActivityEntryProps {
  /**
   * Envelope shown in one recent-activity row.
   *
   * @remarks
   * Metadata comes from the validated workspace collection.
   *
   */
  readonly entry: Envelope;
  /**
   * Opens the selected envelope detail.
   *
   * @remarks
   * The callback receives the matching envelope record.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
}

/**
 * Renders one actionable recent-envelope activity row.
 *
 * @remarks
 * It uses Nex UI button behavior and dashboard-neutral styling.
 *
 * @param props - Envelope metadata and open callback.
 *
 * @param props.entry - Validated envelope displayed in the row.
 *
 * @param props.onOpen - Opens the selected envelope detail.
 *
 * @returns A compact recent-activity button.
 *
 */
function ActivityEntry({ entry, onOpen }: ActivityEntryProps) {
  return (
    <Button
      className="activity-item"
      contentLayout="custom"
      onClick={() => {
        onOpen(entry);
      }}
      size="sm"
      type="button"
      variant="ghost"
    >
      <span className="activity-icon activity-neutral">
        <Icon name="file-signature" size={14} />
      </span>
      <span className="activity-copy">
        <strong>{entry.title}</strong>
        <span>{`${entry.recipient} · ${entry.updatedAt}`}</span>
      </span>
      <Icon name="arrow-right" size={14} />
    </Button>
  );
}

/**
 * Renders recent envelope changes from the workspace collection.
 *
 * @remarks
 * Entries are derived from validated envelope metadata and never synthetic.
 *
 * @param props - Current envelope records and open callback.
 *
 * @param props.envelopes - Workspace envelope collection.
 *
 * @param props.hasEnvelopeData - Whether a validated collection exists.
 *
 * @param props.isEnvelopeDataFetching - Whether cached envelope values revalidate.
 *
 * @param props.isEnvelopeDataLoading - Whether the collection is loading.
 *
 * @param props.onOpen - Opens the selected envelope detail.
 *
 * @returns Recent envelope activity or a contextual state.
 *
 */
function ActivityPanel({
  envelopes,
  hasEnvelopeData,
  isEnvelopeDataFetching,
  isEnvelopeDataLoading,
  onOpen,
}: ActivityPanelProps) {
  const { t } = useNexSignVaultTranslation();
  const recentEntries = envelopes.slice(0, RECENT_ACTIVITY_LIMIT);
  const shouldShowLoading = isEnvelopeDataLoading && !hasEnvelopeData;
  const shouldShowEmpty = hasEnvelopeData && recentEntries.length === 0;
  const shouldShowEntries = !shouldShowLoading && recentEntries.length > 0;

  return (
    <section
      aria-busy={isEnvelopeDataFetching || undefined}
      className="panel activity-panel"
    >
      <div className="panel-header">
        <div>
          <h2>{t("activity:title")}</h2>
          <p>{t("activity:description")}</p>
        </div>
      </div>
      {shouldShowLoading && <ActivityLoadingList />}
      {shouldShowEmpty && (
        <EmptyState
          className="nexMotionReveal"
          title={t(EMPTY_TITLE_KEY)}
          detail={t(EMPTY_DETAIL_KEY)}
        />
      )}
      {shouldShowEntries && (
        <div className="activity-list">
          {recentEntries.map((entry) => (
            <ActivityEntry key={entry.id} entry={entry} onOpen={onOpen} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Renders the overview dashboard.
 *
 * @remarks
 * Attention entries are supplied by a separate workspace query.
 *
 * @param props - Dashboard data and callbacks.
 *
 * @returns The dashboard page element.
 *
 */
export function Dashboard(props: DashboardProps) {
  const hasFetchingEnvelopeData =
    props.isEnvelopeDataFetching && props.hasEnvelopeData;
  const isActivityLoading =
    props.isEnvelopeDataLoading &&
    !props.hasEnvelopeDataError &&
    !props.hasEnvelopeData;
  return (
    <div className="page-content dashboard-page">
      <DashboardHeading firstName={props.firstName} onNew={props.onNew} />
      <DashboardMetrics
        completedCount={props.completedCount}
        draftCount={props.draftCount}
        hasData={props.hasEnvelopeData}
        isFetching={hasFetchingEnvelopeData}
        isLoading={props.isEnvelopeDataLoading}
        onFilter={props.onFilter}
        pendingCount={props.pendingCount}
      />
      <DashboardPanels
        attention={props.attention}
        envelopes={props.envelopes}
        hasEnvelopeData={props.hasEnvelopeData}
        isEnvelopeDataFetching={hasFetchingEnvelopeData}
        isEnvelopeDataLoading={props.isEnvelopeDataLoading}
        onNavigate={props.onNavigate}
        onOpen={props.onOpen}
      />
      <ActivityPanel
        envelopes={props.envelopes}
        hasEnvelopeData={props.hasEnvelopeData}
        isEnvelopeDataFetching={hasFetchingEnvelopeData}
        isEnvelopeDataLoading={isActivityLoading}
        onOpen={props.onOpen}
      />
      <PageFooter detailKey="dashboard:footer" />
    </div>
  );
}
