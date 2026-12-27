import { Select, useTheme, type ThemePreference } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { SettingsPreferenceRow } from "@/modules/settings/presentation/SettingsPreferenceRow.js";

/**
 * Translation key naming the theme preference setting.
 *
 * @remarks The row label and Select accessible name share this copy.
 *
 */
const THEME_LABEL_KEY = "common:theme.label" as const;

/**
 * Renders the theme preference row for the settings page.
 *
 * @remarks
 * Theme persistence remains owned by the Nex UI theme provider; the row uses
 * the same labelled Select composition as the language and timezone settings
 * instead of an isolated theme icon.
 *
 * @returns The accessible theme preference row.
 *
 */
export function SettingsAppearanceSection() {
  const { t } = useNexSignVaultTranslation();
  const { mode, setMode } = useTheme();

  return (
    <SettingsPreferenceRow
      description={t("settings:appearance.themeDescription")}
      label={t(THEME_LABEL_KEY)}
    >
      <Select<ThemePreference>
        className="settings-theme-select"
        label={t(THEME_LABEL_KEY)}
        onValueChange={(nextMode) => {
          const hasSelectedMode = nextMode !== "";
          if (hasSelectedMode) {
            setMode(nextMode);
          }
        }}
        options={[
          { label: t("common:theme.light"), value: "light" },
          { label: t("common:theme.dark"), value: "dark" },
          { label: t("common:theme.system"), value: "system" },
        ]}
        value={mode}
      />
    </SettingsPreferenceRow>
  );
}
