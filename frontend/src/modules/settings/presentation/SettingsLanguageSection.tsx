import { Select } from "@nex-ui/react";
import { useState } from "react";

import type {
  SessionPreferences,
  SessionPreferencesUpdate,
} from "@nexsignvault/validation/session";

import type { NexSignVaultLanguage } from "@/i18n/resources.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { SettingsPreferenceRow } from "@/modules/settings/presentation/SettingsPreferenceRow.js";
import { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Locale resource key for the language preference row label.
 *
 * @remarks The same label names the control and its setting row.
 *
 */
const LANGUAGE_LABEL_KEY = "common:language.label" as const;

/**
 * Describes capabilities and current values supplied to settings sections.
 *
 * @remarks Every preference comes from the authenticated session query.
 *
 */
export interface SettingsSectionProps {
  /**
   * Current validated user preferences from the authenticated session.
   *
   * @remarks Values are user-scoped and returned by the session API.
   *
   */
  readonly preferences: SessionPreferences;
  /**
   * Persists a partial user preference update through the session API.
   *
   * @remarks The callback returns true only after a validated response is cached.
   *
   */
  readonly updatePreferences: (
    preferences: SessionPreferencesUpdate,
  ) => Promise<boolean>;
}

/**
 * One localized language option for the settings combobox.
 *
 * @remarks Values are the supported language identifiers persisted by session.
 *
 */
interface LanguageOption {
  /**
   * Localized visible option name.
   *
   * @remarks Supplied by the active application translation resources.
   *
   */
  readonly label: string;
  /**
   * Supported interface language identifier.
   *
   * @remarks It matches a key in the application translation resource map.
   *
   */
  readonly value: NexSignVaultLanguage;
}

/**
 * Persists a selected locale before applying it to the translation engine.
 *
 * @remarks Failed writes preserve the currently active locale and return false.
 *
 * @param nextLanguage - Supported language selected from the combobox.
 *
 * @param updatePreferences - Session preference persistence capability.
 *
 * @param applyLanguage - Applies the locale after server persistence succeeds.
 *
 * @returns Whether persistence and locale application both succeeded.
 *
 */
async function persistLanguagePreference(
  nextLanguage: NexSignVaultLanguage,
  updatePreferences: SettingsSectionProps["updatePreferences"],
  applyLanguage: (language: NexSignVaultLanguage) => Promise<void>,
): Promise<boolean> {
  const didPersist = await updatePreferences({ language: nextLanguage });
  if (!didPersist) return false;
  try {
    await applyLanguage(nextLanguage);
    return true;
  } catch {
    return false;
  }
}

/**
 * Props for the internal language combobox and its request lifecycle.
 *
 * @remarks This component owns only the language row's pending/error feedback.
 *
 */
interface LanguagePreferenceControlProps {
  /**
   * Active supported language.
   *
   * @remarks It supplies the controlled value shown by Nex UI Select.
   *
   */
  readonly language: NexSignVaultLanguage;
  /**
   * User-scoped preference update operation.
   *
   * @remarks The callback performs the authenticated session PATCH.
   *
   */
  readonly updatePreferences: SettingsSectionProps["updatePreferences"];
}

/**
 * Renders the language combobox with localized pending and error feedback.
 *
 * @remarks The shared Select supplies keyboard navigation and focus behavior.
 *
 * @param props - Active locale and persistence capability.
 *
 * @param props.language - Current supported language.
 *
 * @param props.updatePreferences - Session preference update callback.
 *
 * @returns Accessible language selection control.
 *
 */
function LanguagePreferenceControl({
  language,
  updatePreferences,
}: LanguagePreferenceControlProps) {
  const { changeLanguage, t } = useNexSignVaultTranslation();
  const action = usePendingAction();
  const [hasError, setHasError] = useState(false);
  const isPending = action.pending !== null;
  const loadingLabel = t("common:language.updating");
  const options: readonly LanguageOption[] = [
    { label: t("common:language.english"), value: "en" },
    { label: t("common:language.portugueseBrazil"), value: "pt-BR" },
  ];
  const updateFailedLabel = t("common:toast.languageChangeFailed");

  return (
    <>
      {isPending ? (
        <span aria-label={loadingLabel} className="sr-only" role="status">
          {loadingLabel}
        </span>
      ) : null}
      <Select<NexSignVaultLanguage>
        className="settings-language-select"
        disabled={isPending}
        {...(hasError ? { errorMessage: updateFailedLabel } : {})}
        label={t(LANGUAGE_LABEL_KEY)}
        loading={isPending}
        loadingMessage={loadingLabel}
        onValueChange={(nextLanguage) => {
          const isUnchanged = nextLanguage === "" || nextLanguage === language;
          if (isUnchanged) return;
          setHasError(false);
          void action.run(nextLanguage, async () => {
            const didSucceed = await persistLanguagePreference(
              nextLanguage,
              updatePreferences,
              changeLanguage,
            );
            setHasError(!didSucceed);
          });
        }}
        options={options}
        value={language}
      />
    </>
  );
}

/**
 * Renders the user-facing language preference row.
 *
 * @remarks Language copy and persistence stay in this user-owned settings row.
 *
 * @param props - Active locale and session preference update capability.
 *
 * @param props.language - Current application language.
 *
 * @param props.updatePreferences - HTTP-backed preference update callback.
 *
 * @returns A consistently aligned settings row.
 *
 */
export function SettingsLanguageSection({
  language,
  updatePreferences,
}: LanguagePreferenceControlProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <SettingsPreferenceRow
      description={t("settings:languageRegion.languageDescription")}
      label={t(LANGUAGE_LABEL_KEY)}
    >
      <LanguagePreferenceControl
        language={language}
        updatePreferences={updatePreferences}
      />
    </SettingsPreferenceRow>
  );
}
