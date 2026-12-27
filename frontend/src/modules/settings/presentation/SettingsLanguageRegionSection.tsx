import {
  SettingsLanguageSection,
  type SettingsSectionProps,
} from "@/modules/settings/presentation/SettingsLanguageSection.js";
import { SettingsTimeZoneSection } from "@/modules/settings/presentation/SettingsTimeZoneSection.js";

/**
 * Renders related language and timezone preferences as one settings section.
 *
 * @remarks Both rows update the same authenticated-user preference record.
 *
 * @param props - Session preferences and persistence capability.
 *
 * @param props.preferences - Current validated session preferences.
 *
 * @param props.updatePreferences - HTTP-backed preference update operation.
 *
 * @returns Compact language and region preference rows.
 *
 */
export function SettingsLanguageRegionSection({
  preferences,
  updatePreferences,
}: SettingsSectionProps) {
  return (
    <div className="settings-language-region">
      <SettingsLanguageSection
        language={preferences.language}
        updatePreferences={updatePreferences}
      />
      <SettingsTimeZoneSection
        preference={preferences.timeZone}
        updatePreferences={updatePreferences}
      />
    </div>
  );
}
