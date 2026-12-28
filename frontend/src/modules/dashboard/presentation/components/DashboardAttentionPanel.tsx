import {
  Button,
  EmptyState,
  Icon,
  Skeleton,
  SkeletonRegion,
} from "@nex-ui/react";

import { AppSections, type Section } from "@/app/navigation.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { dashboardDisplayConstants } from "@/modules/dashboard/data/dashboard-constants.js";
import {
  EnvelopeDisplayStatuses,
  statusTranslationKeys,
  type Envelope,
} from "@/modules/envelopes/presentation/index.js";

import type { ReactNode } from "react";

/**
 * Describes attention panel data and navigation callbacks.
 *
 * @remarks
 * The dashboard supplies attention entries and query state.
 *
 */
interface DashboardAttentionPanelProps {
  /**
   * Callback requesting navigation to a section.
   *
   * @remarks
   * The panel footer opens the envelope list.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Whether the envelope collection query is fetching.
   *
   * @remarks
   * Skeletons appear only before any collection result is available.
   *
   */
  readonly isEnvelopeDataLoading: boolean;
  /**
   * Whether cached attention results are revalidating in the background.
   *
   * @remarks
   * Existing rows remain visible while the panel exposes busy state.
   *
   */
  readonly isEnvelopeDataFetching: boolean;
  /**
   * Whether the current collection key has a previously validated result.
   *
   * @remarks
   * Cached attention content remains visible during a background refresh.
   *
   */
  readonly hasEnvelopeData: boolean;
  /**
   * Whether the envelope request failed.
   *
   * @remarks
   * Failed requests do not show a false empty state.
   *
   */
  readonly hasEnvelopeDataError: boolean;
  /**
   * Callback opening a selected envelope.
   *
   * @remarks
   * Attention controls pass the selected entry.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
  /**
   * Envelopes requiring attention.
   *
   * @remarks
   * The panel shows a limited prefix and the total count.
   *
   */
  readonly urgent: readonly Envelope[];
  /**
   * Total matching records across the workspace, before pagination.
   *
   * @remarks
   * The displayed rows are only a bounded prefix of this count.
   *
   */
  readonly totalItems: number;
}

/**
 * Renders attention items as envelope buttons.
 *
 * @remarks
 * Only the configured number of entries is shown.
 *
 * @param root0 - Attention entries and their open callback.
 *
 * @param root0.urgent - Envelopes requiring attention.
 *
 * @param root0.onOpen - Envelope open callback.
 *
 * @returns The attention list.
 *
 */
function AttentionItems({
  urgent,
  onOpen,
}: {
  /**
   * Envelopes requiring attention.
   *
   * @remarks
   * The attention panel shows a limited prefix and the total count.
   *
   */
  readonly urgent: readonly Envelope[];
  /**
   * Callback opening a selected envelope.
   *
   * @remarks
   * Envelope controls pass the selected entry.
   *
   */
  readonly onOpen: (envelope: Envelope) => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <div className="attention-list nexMotionReveal">
      {urgent
        .slice(0, dashboardDisplayConstants.attentionItemCount)
        .map((item) => {
          const isExpiringSoon =
            item.status === EnvelopeDisplayStatuses.ExpiringSoon;

          return (
            <Button
              className="attention-item"
              contentLayout="custom"
              key={item.id}
              onClick={() => {
                onOpen(item);
              }}
              variant="ghost"
            >
              <span
                className={`attention-status ${
                  isExpiringSoon ? "attention-warning" : ""
                }`}
              />
              <span className="attention-copy">
                <strong>{item.title}</strong>
                <small>
                  {item.recipient} · {t(statusTranslationKeys[item.status])}
                </small>
              </span>
              <Icon name="chevron-right" size={15} />
            </Button>
          );
        })}
    </div>
  );
}

/**
 * Renders the attention panel's initial loading rows.
 *
 * @remarks
 * The consumer-localized loading status remains announced while row shapes
 * stay decorative and cannot be mistaken for envelope actions.
 *
 * @param root0 - Localized status copy for the loading region.
 *
 * @param root0.label - Accessible name announced while attention rows load.
 *
 * @returns An accessible busy region with inert row placeholders.
 *
 */
function AttentionLoadingSkeleton({
  label,
}: {
  /**
   * Localized accessible name for the loading region.
   *
   * @remarks
   * The same text labels the status announcement and busy content.
   *
   */
  readonly label: string;
}) {
  const placeholderRows = [
    ...Array.from({
      length: dashboardDisplayConstants.attentionItemCount,
    }).keys(),
  ];
  return (
    <SkeletonRegion label={label}>
      <div aria-hidden="true" className="attention-list">
        {placeholderRows.map((rowIndex) => (
          <div
            className="attention-item attention-item-placeholder"
            key={rowIndex}
          >
            <Skeleton
              className="attention-status-placeholder"
              shape="circular"
            />
            <span className="attention-copy">
              <Skeleton height="0.875rem" width="65%" />
              <Skeleton height="0.75rem" width="45%" />
            </span>
            <Skeleton height="0.9375rem" width="0.9375rem" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/**
 * Presents the attention count without treating unavailable data as zero.
 *
 * @remarks
 * A settled error uses an unavailable marker instead of a numeric value.
 *
 * @param hasData - Whether the collection has a validated result.
 *
 * @param isLoading - Whether an initial collection request is pending.
 *
 * @param count - Number of attention items in the validated result.
 *
 * @returns A count, decorative placeholder, or unavailable marker.
 *
 */
function renderAttentionCount(
  hasData: boolean,
  isLoading: boolean,
  count: number,
) {
  if (hasData) {
    return count;
  }
  if (isLoading) {
    return <Skeleton height="0.75rem" width="1rem" />;
  }
  return "—";
}

/**
 * Renders the attention panel's heading and resolved count presentation.
 *
 * @remarks
 * The count may be a decorative placeholder while data is unavailable.
 *
 * @param root0 - The count content for the current collection state.
 *
 * @param root0.count - A numeric count, placeholder, or unavailable marker.
 *
 * @returns The localized panel heading.
 *
 */
function AttentionPanelHeader({
  count,
}: {
  /**
   * Resolved count or placeholder for the current collection state.
   *
   * @remarks
   * The caller determines whether the underlying data is available.
   *
   */
  readonly count: ReactNode;
}) {
  const { t } = useNexSignVaultTranslation();
  return (
    <div className="panel-header">
      <div>
        <h2>{t("dashboard:attentionTitle")}</h2>
        <p>{t("dashboard:attentionDescription")}</p>
      </div>
      <span className="panel-count">{count}</span>
    </div>
  );
}

/**
 * Renders the attention panel footer action opening the envelope list.
 *
 * @remarks
 * The footer uses the panel navigation callback instead of a direct route.
 *
 * @param props - Section navigation callback.
 *
 * @param props.onNavigate - Selects the requested application section.
 *
 * @returns The localized footer button.
 *
 */
function AttentionFooter({
  onNavigate,
}: Pick<DashboardAttentionPanelProps, "onNavigate">) {
  const { t } = useNexSignVaultTranslation();
  return (
    <Button
      className="attention-footer"
      contentLayout="custom"
      onClick={() => {
        onNavigate(AppSections.Envelopes);
      }}
      variant="ghost"
    >
      {t("dashboard:inbox")} <Icon name="arrow-right" size={14} />
    </Button>
  );
}

/**
 * Renders pending, attention, and empty states for the dashboard panel.
 *
 * @remarks
 * It keeps validated cached content visible during refresh or request failure.
 *
 * @param root0 - Attention data, query state, and callbacks.
 *
 * @param root0.hasEnvelopeData - Whether cached collection content is available.
 *
 * @param root0.hasEnvelopeDataError - Whether the collection query failed.
 *
 * @param root0.isEnvelopeDataFetching - Whether cached attention data revalidates.
 *
 * @param root0.isEnvelopeDataLoading - Whether the collection is pending.
 *
 * @param root0.onNavigate - Callback navigating to a section.
 *
 * @param root0.onOpen - Callback opening an envelope.
 *
 * @param root0.urgent - Envelopes requiring attention.
 *
 * @param root0.totalItems - Total number of matching workspace envelopes.
 *
 * @returns Rendered attention section listing envelopes that need action.
 *
 */
export function DashboardAttentionPanel({
  hasEnvelopeData,
  hasEnvelopeDataError,
  isEnvelopeDataFetching,
  isEnvelopeDataLoading,
  onNavigate,
  onOpen,
  urgent,
  totalItems,
}: DashboardAttentionPanelProps) {
  const { t } = useNexSignVaultTranslation();
  const hasUrgentEnvelopes = urgent.length > 0;
  const canShowEmptyState = hasEnvelopeData && totalItems === 0;
  const shouldShowLoadingSkeleton =
    !hasEnvelopeData && isEnvelopeDataLoading && !hasEnvelopeDataError;
  const shouldShowAttentionItems = hasUrgentEnvelopes;

  return (
    <section
      aria-busy={isEnvelopeDataFetching || undefined}
      className="panel attention-panel"
    >
      <AttentionPanelHeader
        count={renderAttentionCount(
          hasEnvelopeData,
          shouldShowLoadingSkeleton,
          totalItems,
        )}
      />
      {shouldShowLoadingSkeleton && (
        <AttentionLoadingSkeleton label={t("dashboard:loadingAttention")} />
      )}
      {shouldShowAttentionItems && (
        <AttentionItems onOpen={onOpen} urgent={urgent} />
      )}
      {canShowEmptyState && (
        <EmptyState
          className="nexMotionReveal"
          title={t("dashboard:allClearTitle")}
          detail={t("dashboard:allClearDescription")}
        />
      )}
      <AttentionFooter onNavigate={onNavigate} />
    </section>
  );
}
