import {
  Button,
  Icon,
  PageHeader,
  Skeleton,
  type IconName,
} from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { NexSignVaultTranslationKey } from "@/i18n/use-nexsignvault-translation.js";
import { dashboardDisplayConstants } from "@/modules/dashboard/data/dashboard-constants.js";
import {
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Hour at which the localized dashboard greeting changes to afternoon.
 *
 * @remarks
 * The comparison uses the browser's local clock and 24-hour format.
 *
 */
const afternoonGreetingStartHour = 12;
/**
 * Hour at which the localized dashboard greeting changes to evening.
 *
 * @remarks
 * The comparison uses the browser's local clock and 24-hour format.
 *
 */
const eveningGreetingStartHour = 18;
/**
 * Canonical time-specific greeting translation keys.
 *
 * @remarks
 * Clock selection and generic greeting mapping share these values.
 *
 */
const greetingTranslationKeys = {
  morning: "dashboard:greetingMorning",
  afternoon: "dashboard:greetingAfternoon",
  evening: "dashboard:greetingEvening",
} as const;
/**
 * Translation key for a dashboard greeting period.
 *
 * @remarks
 * The type is derived from the canonical greeting-key collection.
 *
 */
type GreetingTranslationKey =
  (typeof greetingTranslationKeys)[keyof typeof greetingTranslationKeys];
/**
 * Selects generic localized copy for an unavailable session identity.
 *
 * @remarks
 * Unavailable profile data is never replaced with a hard-coded name.
 *
 * @param greetingKey - Time-of-day key selected by the local clock.
 *
 * @returns The matching generic greeting translation key.
 *
 */
function getGenericGreetingTranslationKey(
  greetingKey: GreetingTranslationKey,
): NexSignVaultTranslationKey {
  switch (greetingKey) {
    case greetingTranslationKeys.morning:
      return "dashboard:greetingMorningGeneric";
    case greetingTranslationKeys.afternoon:
      return "dashboard:greetingAfternoonGeneric";
    case greetingTranslationKeys.evening:
      return "dashboard:greetingEveningGeneric";
  }
}

/**
 * Describes a dashboard metric card.
 *
 * @remarks
 * Labels and supporting copy are translation keys.
 *
 */
interface MetricCardProps {
  /**
   * Translation key for the metric label.
   *
   * @remarks
   * Displayed above the metric value.
   *
   */
  readonly label: NexSignVaultTranslationKey;
  /**
   * Metric value to display.
   *
   * @remarks
   * The card pads its string representation.
   *
   */
  readonly value: number;
  /**
   * Whether this metric has a validated server value.
   *
   * @remarks
   * Missing values are not represented as a real zero.
   *
   */
  readonly hasData: boolean;
  /**
   * Whether the collection query is fetching.
   *
   * @remarks
   * A placeholder appears only before the first validated result.
   *
   */
  readonly isLoading: boolean;
  /**
   * Translation key for supporting copy.
   *
   * @remarks
   * Displayed beneath the value.
   *
   */
  readonly helper: NexSignVaultTranslationKey;
  /**
   * Icon component for the metric.
   *
   * @remarks
   * Rendered beside the label.
   *
   */
  readonly icon: IconName;
  /**
   * Translation key for the trend text.
   *
   * @remarks
   * Displayed with a trend icon.
   *
   */
  readonly trend: NexSignVaultTranslationKey;
  /**
   * Callback invoked when the card is activated.
   *
   * @remarks
   * The parent chooses the navigation behavior.
   *
   */
  readonly onClick: () => void;
}

/**
 * Describes the counts and navigation for dashboard metrics.
 *
 * @remarks
 * Each metric selects the corresponding envelope collection filter.
 *
 */
interface DashboardMetricsProps {
  /**
   * Completed envelope count.
   *
   * @remarks
   * Displayed in the completed metric.
   *
   */
  readonly completedCount: number;
  /**
   * Draft envelope count.
   *
   * @remarks
   * Displayed in the draft metric.
   *
   */
  readonly draftCount: number;
  /**
   * Pending envelope count.
   *
   * @remarks
   * Displayed in the pending metric.
   *
   */
  readonly pendingCount: number;
  /**
   * Whether the current collection key has validated server data.
   *
   * @remarks
   * Cached values remain visible during background refresh.
   *
   */
  readonly hasData: boolean;
  /**
   * Whether the collection query is fetching.
   *
   * @remarks
   * Metric placeholders are shown only before the first result.
   *
   */
  readonly isLoading: boolean;
  /**
   * Opens the envelope list with a selected metric's filter.
   *
   * @remarks
   * The application coordinates navigation and server-side filtering.
   *
   */
  readonly onFilter: (filter: EnvelopeFilter) => void;
}

/**
 * Selects the greeting translation for the current local hour.
 *
 * @remarks
 * Morning applies before noon, afternoon before 18:00, and evening afterward.
 *
 * @param hour - Current local hour in 24-hour format.
 *
 * @returns The translation key for the matching greeting period.
 *
 */
function getGreetingTranslationKey(hour: number): GreetingTranslationKey {
  const isMorning = hour < afternoonGreetingStartHour;

  if (isMorning) {
    return greetingTranslationKeys.morning;
  }

  const isAfternoon = hour < eveningGreetingStartHour;

  if (isAfternoon) {
    return greetingTranslationKeys.afternoon;
  }

  return greetingTranslationKeys.evening;
}

/**
 * Renders the localized dashboard heading.
 *
 * @remarks
 * The date uses the current language and the action requests envelope creation.
 *
 * @param root0 - Heading properties.
 *
 * @param root0.firstName - Session-provided first name for the greeting.
 *
 * @param root0.onNew - Envelope creation callback.
 *
 * @returns The heading element.
 *
 */
export function DashboardHeading({
  firstName,
  onNew,
}: {
  /**
   * Session-provided first name for the greeting.
   *
   * @remarks
   * Generic translated copy is used until this value is available.
   *
   */
  readonly firstName?: string | undefined;
  /**
   * Callback requesting a new envelope.
   *
   * @remarks
   * The create control invokes this callback.
   *
   */
  readonly onNew: () => void;
}) {
  const { t, language } = useNexSignVaultTranslation();
  const dateLabel = new Intl.DateTimeFormat(language, {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  })
    .format(new Date())
    .toLocaleUpperCase(language);
  const currentHour = new Date().getHours();
  const greetingKey = getGreetingTranslationKey(currentHour);
  const hasFirstName = firstName !== undefined && firstName.trim().length > 0;
  const greeting = hasFirstName
    ? t(greetingKey, { name: firstName })
    : t(getGenericGreetingTranslationKey(greetingKey));

  return (
    <PageHeader
      actions={
        <Button aria-haspopup="dialog" onClick={onNew} variant="primary">
          <Icon name="plus" size={17} /> {t("envelopes:envelope.list.create")}
        </Button>
      }
      className="page-heading"
      description={t("dashboard:intro")}
      eyebrow={
        <span className="date-line">
          <span className="date-dot" />
          {dateLabel}
        </span>
      }
      title={
        <>
          {greeting} <span className="greeting-mark">✳</span>
        </>
      }
    />
  );
}

/**
 * Renders a navigable dashboard metric.
 *
 * @remarks
 * The value is padded and labels are translated.
 *
 * @param root0 - Metric card properties.
 *
 * @param root0.label - Metric label key.
 *
 * @param root0.value - Metric value.
 *
 * @param root0.hasData - Whether the value belongs to a validated collection.
 *
 * @param root0.isLoading - Whether the initial collection request is active.
 *
 * @param root0.helper - Supporting text key.
 *
 * @param root0.icon - Metric icon.
 *
 * @param root0.trend - Trend text key.
 *
 * @param root0.onClick - Activation callback.
 *
 * @returns The metric button.
 *
 */
function MetricCard({
  label,
  value,
  hasData,
  isLoading,
  helper,
  icon,
  trend,
  onClick,
}: MetricCardProps) {
  const { t } = useNexSignVaultTranslation();
  const shouldShowLoadingPlaceholder = isLoading && !hasData;
  const shouldShowUnavailableMetric = !isLoading && !hasData;
  const metricValueLength = dashboardDisplayConstants.metricValueLength;

  return (
    <Button
      className="metric-card"
      contentLayout="custom"
      onClick={onClick}
      variant="ghost"
    >
      <div className="metric-top">
        <span>{t(label)}</span>
        <span className="metric-icon">
          <Icon name={icon} size={17} />
        </span>
      </div>
      <strong
        aria-busy={shouldShowLoadingPlaceholder || undefined}
        className="metric-value"
      >
        {shouldShowLoadingPlaceholder && (
          <Skeleton height="1.15em" width="2.5rem" />
        )}
        {hasData && (
          <span className="nexMotionReveal">
            {String(value).padStart(metricValueLength, "0")}
          </span>
        )}
        {shouldShowUnavailableMetric && "—"}
      </strong>
      <span className="metric-helper">{t(helper)}</span>
      <span className="metric-trend">
        {t(trend)}
        <Icon name="arrow-up-right" size={13} />
      </span>
    </Button>
  );
}

/**
 * Renders the dashboard envelope metrics.
 *
 * @remarks
 * Each metric selects the envelope filter matching its server summary.
 *
 * @param root0 - Dashboard metric data, loading state, and navigation.
 *
 * @param root0.completedCount - Completed envelope count.
 *
 * @param root0.draftCount - Draft envelope count.
 *
 * @param root0.hasData - Whether the current collection has validated data.
 *
 * @param root0.isLoading - Whether the first collection request is active.
 *
 * @param root0.onFilter - Opens envelopes with the selected metric filter.
 *
 * @param root0.pendingCount - Pending envelope count.
 *
 * @returns The metrics section.
 *
 */
export function DashboardMetrics({
  completedCount,
  draftCount,
  hasData,
  isLoading,
  onFilter,
  pendingCount,
}: DashboardMetricsProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <section aria-label={t("dashboard:metricsLabel")} className="metrics-grid">
      <MetricCard
        helper="dashboard:metrics.pending.helper"
        icon="clock-3"
        label="dashboard:metrics.pending.label"
        hasData={hasData}
        isLoading={isLoading}
        onClick={() => {
          onFilter(EnvelopeFilters.InProgress);
        }}
        trend="dashboard:metrics.pending.trend"
        value={pendingCount}
      />
      <MetricCard
        helper="dashboard:metrics.completed.helper"
        icon="file-check"
        label="dashboard:metrics.completed.label"
        hasData={hasData}
        isLoading={isLoading}
        onClick={() => {
          onFilter(EnvelopeDisplayStatuses.Completed);
        }}
        trend="dashboard:metrics.completed.trend"
        value={completedCount}
      />
      <MetricCard
        helper="dashboard:metrics.drafts.helper"
        icon="file-text"
        label="dashboard:metrics.drafts.label"
        hasData={hasData}
        isLoading={isLoading}
        onClick={() => {
          onFilter(EnvelopeDisplayStatuses.Draft);
        }}
        trend="dashboard:metrics.drafts.trend"
        value={draftCount}
      />
    </section>
  );
}

/**
 * Renders the envelope creation action strip.
 *
 * @remarks
 * The action invokes the supplied creation callback.
 *
 * @param root0 - Action strip properties.
 *
 * @param root0.onNew - Envelope creation callback.
 *
 * @returns The action strip.
 *
 */
export function DashboardActionStrip({
  onNew,
}: {
  /**
   * Callback requesting a new envelope.
   *
   * @remarks
   * The create control invokes this callback.
   *
   */
  readonly onNew: () => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <section className="action-strip">
      <div className="action-strip-copy">
        <span className="action-strip-icon">
          <Icon name="file-signature" size={19} />
        </span>
        <div>
          <strong>{t("dashboard:actionTitle")}</strong>
          <span>{t("dashboard:actionDescription")}</span>
        </div>
      </div>
      <Button aria-haspopup="dialog" onClick={onNew} variant="secondary">
        {t("dashboard:createEnvelope")} <Icon name="arrow-right" size={15} />
      </Button>
    </section>
  );
}
