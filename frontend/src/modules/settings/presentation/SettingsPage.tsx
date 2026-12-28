import { PageHeader } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import {
  settingsSections,
  SettingsSection,
  type SettingsSectionDefinition,
} from "@/modules/settings/presentation/settings-sections.js";
import type { SettingsSectionProps } from "@/modules/settings/presentation/SettingsLanguageSection.js";

/**
 * Describes the settings page inputs.
 *
 * @remarks
 * Section definitions can be supplied to extend or test the page composition.
 *
 */
export interface SettingsPageProps extends SettingsSectionProps {
  /**
   * Registered sections to render in display order.
   *
   * @remarks
   * Defaults to the application registry so future settings are added there.
   *
   */
  readonly sections?: readonly SettingsSectionDefinition[];
}

/**
 * Renders the modular application settings page.
 *
 * @remarks
 * The page owns only layout and section registration; each section owns its
 * preference behavior. This keeps future settings additive.
 *
 * @param props - Settings page capabilities and optional section registry.
 *
 * @param props.sections - Optional registered sections to render in order.
 *
 * @param props.preferences - Current authenticated-user preferences.
 *
 * @param props.updatePreferences - HTTP-backed user preference update callback.
 *
 * @returns The complete settings page.
 *
 */
export function SettingsPage({
  sections = settingsSections,
  preferences,
  updatePreferences,
}: SettingsPageProps) {
  const { t } = useNexSignVaultTranslation();

  return (
    <div className="page-content workspace-collection-page settings-page">
      <PageHeader
        description={t("settings:description")}
        title={t("settings:title")}
      />
      <div className="settings-sections">
        {sections.map((definition) => (
          <SettingsSection
            definition={definition}
            key={definition.id}
            preferences={preferences}
            updatePreferences={updatePreferences}
          />
        ))}
      </div>
    </div>
  );
}
