import { AsyncSelect } from "@nex-ui/react";
import { useEffect, useId, useMemo, useState } from "react";

import type {
  SessionPreferences,
  SessionPreferencesUpdate,
} from "@nexsignvault/validation/session";
import { serializeUtcTimestamp } from "@nexsignvault/validation/time";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { SettingsPreferenceRow } from "@/modules/settings/presentation/SettingsPreferenceRow.js";
import { formatDateTime } from "@/shared/formatting/presentation-formatters.js";
import { usePendingAction } from "@/shared/hooks/use-pending-action.js";
import type { TimeZoneOption } from "@/shared/timezone/time-zone-options.js";
import {
  AUTOMATIC_TIME_ZONE_VALUE,
  createTimeZoneOptions,
  searchTimeZoneOptions,
} from "@/shared/timezone/time-zone-options.js";
import {
  formatUtcOffset,
  getTimeZoneOffsetMinutes,
} from "@/shared/timezone/time-zone.js";
import { useEffectiveTimeZone } from "@/shared/timezone/TimeZonePreferenceProvider.js";

/**
 * Translation key for a failed timezone preference write.
 *
 * @remarks It is shared by the selector and persistence feedback.
 *
 */
const TIME_ZONE_SAVE_ERROR_KEY = "settings:timeZone.saveFailed" as const;
/**
 * Translation key for the visible timezone preference label.
 *
 * @remarks It names the settings row and its accessible search control.
 *
 */
const TIME_ZONE_LABEL_KEY = "settings:timeZone.label" as const;
/**
 * Translation key for the select's empty result state.
 *
 * @remarks It is shared by the search popover copy and tests.
 *
 */
const TIME_ZONE_EMPTY_KEY = "settings:timeZone.empty" as const;
/**
 * Interval in milliseconds between live preview clock refreshes.
 *
 * @remarks A minute keeps the compact preview current without frequent work.
 *
 */
const PREVIEW_REFRESH_INTERVAL_MS = 60_000;

/**
 * Describes capabilities used by the timezone setting.
 *
 * @remarks The current preference and updater are user-scoped session data.
 *
 */
interface SettingsTimeZoneSectionProps {
  /**
   * Current validated timezone preference.
   *
   * @remarks Automatic stores no zone; Manual stores an IANA identifier.
   *
   */
  readonly preference: SessionPreferences["timeZone"];
  /**
   * Persists the requested user preference update.
   *
   * @remarks The callback returns true only after a validated HTTP response.
   *
   */
  readonly updatePreferences: (
    preferences: SessionPreferencesUpdate,
  ) => Promise<boolean>;
}

/**
 * Request data supplied to the local AsyncSelect option loader.
 *
 * @remarks Request cancellation comes from the shared control contract.
 *
 */
interface TimeZoneLoadRequest {
  /**
   * Debounced search text.
   *
   * @remarks It may contain a city, region, IANA identifier or offset.
   *
   */
  readonly search: string;
  /**
   * One-based page requested by AsyncSelect.
   *
   * @remarks Page one contains the first bounded slice of matching zones.
   *
   */
  readonly page: number;
  /**
   * Maximum results requested for the page.
   *
   * @remarks The shared select controls this count for viewport performance.
   *
   */
  readonly pageSize: number;
  /**
   * Signal cancelled when the search is superseded or closed.
   *
   * @remarks Local filtering still honors cancellation before computing results.
   *
   */
  readonly signal: AbortSignal;
}

/**
 * Props used by the settings timezone combobox row.
 *
 * @remarks It remains a NexSignVault composition of the public Nex UI control.
 *
 */
interface TimeZoneSelectProps {
  /**
   * Current timezone option catalog.
   *
   * @remarks Offsets in option labels were computed for the page's current instant.
   *
   */
  readonly options: readonly TimeZoneOption[];
  /**
   * Selected Automatic sentinel or Manual IANA identifier.
   *
   * @remarks This is a controlled value from the authenticated session preference.
   *
   */
  readonly selectedZone: string;
  /**
   * Selected option used when it is outside the currently loaded result page.
   *
   * @remarks The option keeps the trigger label stable when searching.
   *
   */
  readonly selectedOption: TimeZoneOption | undefined;
  /**
   * Whether a preference write is pending.
   *
   * @remarks The trigger is disabled and announced busy during the request.
   *
   */
  readonly isPending: boolean;
  /**
   * Whether the previous preference write failed.
   *
   * @remarks Error feedback is associated with the shared select trigger.
   *
   */
  readonly hasError: boolean;
  /**
   * Persists the newly selected option value.
   *
   * @remarks Empty and unchanged values are filtered before this callback.
   *
   */
  readonly onSelect: (value: string) => void;
  /**
   * Identifier of the compact local-time preview associated with the selector.
   *
   * @remarks The trigger exposes the preview through `aria-describedby`.
   *
   */
  readonly previewId: string;
}

/**
 * Loads one result page from a prebuilt local timezone catalog.
 *
 * @remarks No request delay is added; the shared select handles query debounce.
 *
 * @param options - Complete timezone catalog for the current instant.
 *
 * @param request - Search and page request from AsyncSelect.
 *
 * @param request.search - Debounced text query.
 *
 * @param request.page - One-based result page.
 *
 * @param request.pageSize - Maximum result count.
 *
 * @param request.signal - Cancellation signal.
 *
 * @returns Matching option page and total page count.
 *
 */
function loadTimeZonePage(
  options: readonly TimeZoneOption[],
  request: TimeZoneLoadRequest,
) {
  const isRequestCancelled = request.signal.aborted;
  if (isRequestCancelled) {
    return Promise.resolve({ options: [], page: request.page, totalPages: 0 });
  }
  const result = searchTimeZoneOptions({
    options,
    search: request.search,
    page: request.page,
    pageSize: request.pageSize,
  });
  return Promise.resolve({
    options: result.options,
    page: request.page,
    totalPages: result.totalPages,
  });
}

/**
 * Renders the settings-owned timezone selector row using Nex UI AsyncSelect.
 *
 * @remarks The shared control owns popup positioning, keyboard behavior and transitions.
 *
 * @param props - Catalog, selection state and localized copy.
 *
 * @param props.options - Timezone options with date-specific offsets.
 *
 * @param props.selectedZone - Current preference selector value.
 *
 * @param props.selectedOption - Display metadata for the active selection.
 *
 * @param props.isPending - Whether persistence is in progress.
 *
 * @param props.hasError - Whether the last preference write failed.
 *
 * @param props.onSelect - Callback persisting a different timezone choice.
 *
 * @param props.previewId - Preview id associated through `aria-describedby`.
 *
 * @returns A searchable accessible timezone combobox.
 *
 */
function TimeZoneSelect({
  options,
  selectedZone,
  selectedOption,
  isPending,
  hasError,
  onSelect,
  previewId,
}: TimeZoneSelectProps) {
  const { t } = useNexSignVaultTranslation();
  const hasSelectedOption = selectedOption !== undefined;
  return (
    <AsyncSelect
      aria-busy={isPending}
      aria-describedby={previewId}
      className="settings-time-zone-select"
      debounceMs={120}
      disabled={isPending}
      emptyMessage={t(TIME_ZONE_EMPTY_KEY)}
      {...(hasError ? { errorMessage: t(TIME_ZONE_SAVE_ERROR_KEY) } : {})}
      label={t(TIME_ZONE_LABEL_KEY)}
      loadErrorMessage={t("settings:timeZone.loadFailed")}
      loadingMessage={t("settings:timeZone.loading")}
      loadingMoreMessage={t("settings:timeZone.loadingMore")}
      loadOptions={(request) => loadTimeZonePage(options, request)}
      onValueChange={(value) => {
        const hasValue = value !== "";
        const isDifferentCurrentChoice = value !== selectedZone;
        const shouldPersist = hasValue && isDifferentCurrentChoice;
        if (shouldPersist) onSelect(value);
      }}
      pageSize={24}
      placeholder={t("settings:timeZone.placeholder")}
      retryLabel={t("common:actions.retry")}
      searchClearLabel={t("settings:timeZone.searchClearLabel")}
      searchLabel={t("settings:timeZone.searchLabel")}
      searchPlaceholder={t("settings:timeZone.searchPlaceholder")}
      {...(hasSelectedOption ? { selectedOption } : {})}
      value={selectedZone}
    />
  );
}

/**
 * Renders persisted status and the live local-time example.
 *
 * @remarks The UTC source instant remains unchanged while Intl displays its zone form.
 *
 * @param props - Preview instant and effective zone plus request status.
 *
 * @param props.instant - Current absolute instant.
 *
 * @param props.language - Active application language.
 *
 * @param props.timeZone - Effective timezone resolved from the preference.
 *
 * @param props.isPending - Whether a preference write is pending.
 *
 * @param props.hasSaved - Whether the latest write succeeded.
 *
 * @param props.previewId - Identifier referenced by the trigger description.
 *
 * @returns Localized preview and appropriate save feedback.
 *
 */
function TimeZonePreview({
  instant,
  language,
  timeZone,
  isPending,
  hasSaved,
  previewId,
}: {
  /**
   * Current absolute instant.
   *
   * @remarks Serialization retains the UTC Z representation.
   *
   */
  readonly instant: Date;
  /**
   * Active interface locale.
   *
   * @remarks It controls the preview's date and time wording.
   *
   */
  readonly language: "en" | "pt-BR";
  /**
   * Effective IANA timezone used only for display conversion.
   *
   * @remarks Manual mode or Automatic browser detection supplies this value.
   *
   */
  readonly timeZone: string;
  /**
   * Whether the preference write remains pending.
   *
   * @remarks A status announcement describes this real request state.
   *
   */
  readonly isPending: boolean;
  /**
   * Whether the latest preference write succeeded.
   *
   * @remarks Success is shown only after the session API confirms persistence.
   *
   */
  readonly hasSaved: boolean;
  /**
   * Identifier referenced by the timezone trigger's `aria-describedby`.
   *
   * @remarks It keeps the compact preview visually and semantically associated.
   *
   */
  readonly previewId: string;
}) {
  const { t } = useNexSignVaultTranslation();
  const utcValue = serializeUtcTimestamp(instant);
  const localTime = formatDateTime(utcValue, language, timeZone);
  const offsetText = formatUtcOffset(
    getTimeZoneOffsetMinutes(instant, timeZone),
  );
  const statusText = isPending ? t("settings:timeZone.updating") : null;
  const savedText = hasSaved ? t("settings:timeZone.saved") : null;
  return (
    <>
      {statusText === null ? null : (
        <span aria-label={statusText} className="sr-only" role="status">
          {statusText}
        </span>
      )}
      {savedText === null ? null : (
        <span className="settings-preference-success" role="status">
          {savedText}
        </span>
      )}
      <p className="settings-time-zone-preview" id={previewId}>
        <span className="settings-time-zone-preview-label">
          {t("settings:timeZone.preview")}
        </span>
        <time dateTime={utcValue}>{localTime}</time>
        <span className="settings-time-zone-preview-zone">
          {`${timeZone} · ${offsetText}`}
        </span>
      </p>
    </>
  );
}

/**
 * Persists Automatic mode or the selected Manual IANA timezone.
 *
 * @remarks Validation at the session boundary rejects unsupported identifiers.
 *
 * @param value - Automatic sentinel or selected IANA timezone.
 *
 * @param updatePreferences - HTTP-backed user preference update capability.
 *
 * @returns Whether the server confirmed persistence.
 *
 */
async function persistTimeZoneChoice(
  value: string,
  updatePreferences: SettingsTimeZoneSectionProps["updatePreferences"],
): Promise<boolean> {
  const isAutomaticMode = value === AUTOMATIC_TIME_ZONE_VALUE;
  const timeZone = isAutomaticMode
    ? ({ mode: "automatic" } as const)
    : ({ mode: "manual", zone: value } as const);
  return updatePreferences({ timeZone });
}

/**
 * Data needed to resolve one displayed timezone option catalog.
 *
 * @remarks The date is stable for the current page view so offsets stay consistent.
 *
 */
interface TimeZoneOptionModelInput {
  /**
   * Browser-resolved zone used by Automatic mode.
   *
   * @remarks The context has already applied UTC fallback if detection failed.
   *
   */
  readonly detectedZone: string;
  /**
   * Current validated timezone preference.
   *
   * @remarks It selects Automatic or one Manual IANA identifier.
   *
   */
  readonly preference: SessionPreferences["timeZone"];
  /**
   * Locale translator for option labels.
   *
   * @remarks Labels follow the current application language.
   *
   */
  readonly translate: ReturnType<typeof useNexSignVaultTranslation>["t"];
}

/**
 * Creates option catalog and selected value from the current user preference.
 *
 * @remarks Intl offsets are calculated once for the current settings view.
 *
 * @param input - Browser zone, preference and localized option labels.
 *
 * @param input.detectedZone - Validated browser IANA timezone.
 *
 * @param input.preference - Current Automatic or Manual preference.
 *
 * @param input.translate - Locale translator for option labels.
 *
 * @returns Instant, options, selected value and matching selected option.
 *
 */
function useTimeZoneOptionModel({
  detectedZone,
  preference,
  translate,
}: TimeZoneOptionModelInput) {
  const [instant, setInstant] = useState(() => new Date());
  useEffect(() => {
    /**
     * Refreshes the preview and current offsets once per minute.
     *
     * @remarks The interval is cleared on unmount and never fabricates data.
     *
     * @returns Nothing; updates the preview instant state.
     *
     */
    function refreshInstant(): void {
      setInstant(new Date());
    }
    const refreshInterval = window.setInterval(
      refreshInstant,
      PREVIEW_REFRESH_INTERVAL_MS,
    );
    return () => {
      window.clearInterval(refreshInterval);
    };
  }, []);
  const options = useMemo(
    () =>
      createTimeZoneOptions({
        automaticLabel: translate("settings:timeZone.automatic"),
        timeZoneLabel: translate("settings:timeZone.identifier"),
        instant,
        detectedZone,
      }),
    [detectedZone, instant, translate],
  );
  const isManualPreference = preference.mode === "manual";
  const selectedZone = isManualPreference
    ? preference.zone
    : AUTOMATIC_TIME_ZONE_VALUE;
  const selectedOption = options.find(
    (option) => option.value === selectedZone,
  );
  return { instant, options, selectedOption, selectedZone };
}

/**
 * Owns asynchronous preference state for timezone selection.
 *
 * @remarks A success flag is set only when the session port confirms persistence.
 *
 * @param updatePreferences - User-scoped session update capability.
 *
 * @returns Pending, error, success and selection callback state.
 *
 */
function useTimeZonePreferenceUpdate(
  updatePreferences: SettingsTimeZoneSectionProps["updatePreferences"],
) {
  const action = usePendingAction();
  const [hasError, setHasError] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);

  /**
   * Saves a different Automatic or Manual selector value.
   *
   * @remarks The previous controlled value remains while persistence is pending.
   *
   * @param value - Automatic sentinel or selected IANA timezone.
   *
   * @returns Nothing; result feedback is stored after the request settles.
   *
   */
  function selectTimeZone(value: string): void {
    setHasError(false);
    setHasSaved(false);
    void action.run("timeZone", async () => {
      const didPersist = await persistTimeZoneChoice(value, updatePreferences);
      setHasSaved(didPersist);
      setHasError(!didPersist);
    });
  }

  return {
    hasError,
    hasSaved,
    isPending: action.pending !== null,
    selectTimeZone,
  };
}

/**
 * Renders the user's automatic/manual timezone selector and live preview.
 *
 * @remarks IANA options are searched locally and current offsets are calculated
 * for the date on which the settings view is rendered.
 *
 * @param props - Persisted preference and update capability.
 *
 * @param props.preference - Current server-persisted timezone preference.
 *
 * @param props.updatePreferences - HTTP-backed user preference update capability.
 *
 * @returns Searchable selection, persistence feedback and local-time preview.
 *
 */
export function SettingsTimeZoneSection({
  preference,
  updatePreferences,
}: SettingsTimeZoneSectionProps) {
  const { detectedZone, zone: effectiveZone } = useEffectiveTimeZone();
  const { language, t } = useNexSignVaultTranslation();
  const optionModel = useTimeZoneOptionModel({
    detectedZone,
    preference,
    translate: t,
  });
  const updateState = useTimeZonePreferenceUpdate(updatePreferences);
  const previewId = useId();

  return (
    <SettingsPreferenceRow
      description={t("settings:timeZone.description")}
      label={t(TIME_ZONE_LABEL_KEY)}
    >
      <TimeZoneSelect
        hasError={updateState.hasError}
        isPending={updateState.isPending}
        onSelect={updateState.selectTimeZone}
        options={optionModel.options}
        previewId={previewId}
        selectedOption={optionModel.selectedOption}
        selectedZone={optionModel.selectedZone}
      />
      <TimeZonePreview
        hasSaved={updateState.hasSaved}
        instant={optionModel.instant}
        isPending={updateState.isPending}
        language={language}
        previewId={previewId}
        timeZone={effectiveZone}
      />
    </SettingsPreferenceRow>
  );
}
