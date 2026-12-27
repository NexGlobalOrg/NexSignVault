import { createElement, type ComponentType } from "react";

import type { NexSignVaultTranslationKey } from "@/i18n/resources.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { SettingsAppearanceSection } from "@/modules/settings/presentation/SettingsAppearanceSection.js";
import { SettingsLanguageRegionSection } from "@/modules/settings/presentation/SettingsLanguageRegionSection.js";
import type { SettingsSectionProps } from "@/modules/settings/presentation/SettingsLanguageSection.js";

/**
 * Describes one registered settings section.
 *
 * @remarks
 * New settings are added by appending a definition to `settingsSections`
 * without changing the settings page layout.
 *
 */
export interface SettingsSectionDefinition {
  /**
   * Stable identifier used for section keys and DOM anchors.
   *
   * @remarks
   * Identifiers must remain unique and URL-anchor friendly.
   *
   */
  readonly id: string;
  /**
   * Localized heading key for the section.
   *
   * @remarks
   * Displayed as the section's level-two heading.
   *
   */
  readonly titleKey: NexSignVaultTranslationKey;
  /**
   * Localized supporting description key for the section.
   *
   * @remarks
   * Rendered beneath the section heading.
   *
   */
  readonly descriptionKey: NexSignVaultTranslationKey;
  /**
   * Section content component receiving the page capabilities.
   *
   * @remarks
   * New settings compose this component contract without changing the page.
   *
   */
  readonly component: ComponentType<SettingsSectionProps>;
}

/**
 * Default settings sections in display order.
 *
 * @remarks
 * The registry remains the single extension point for future settings
 * categories. Each definition owns its copy and content component.
 *
 */
export const settingsSections: readonly SettingsSectionDefinition[] = [
  {
    id: "appearance",
    titleKey: "settings:appearance.title",
    descriptionKey: "settings:appearance.description",
    component: SettingsAppearanceSection,
  },
  {
    id: "language",
    titleKey: "settings:languageRegion.title",
    descriptionKey: "settings:languageRegion.description",
    component: SettingsLanguageRegionSection,
  },
];

/**
 * Renders one registered settings section with its shared heading layout.
 *
 * @remarks
 * Keeping the heading and section shell centralized allows future section
 * definitions to compose consistently.
 *
 * @param props - Section definition and page capabilities.
 *
 * @param props.definition - Registered section metadata and content component.
 *
 * @param props.preferences - Current authenticated-user preferences.
 *
 * @param props.updatePreferences - HTTP-backed user preference update capability.
 *
 * @returns A labelled settings section.
 *
 */
export function SettingsSection({
  definition,
  preferences,
  updatePreferences,
}: {
  /**
   * Registered section definition to render.
   *
   * @remarks
   * The definition provides stable identity, copy keys and content component.
   *
   */
  readonly definition: SettingsSectionDefinition;
  /**
   * Current authenticated-user preferences.
   *
   * @remarks
   * The settings section displays values validated by the session adapter.
   *
   */
  readonly preferences: SettingsSectionProps["preferences"];
  /**
   * Session preference update capability passed to registered sections.
   *
   * @remarks
   * Sections use it to persist only the settings value being changed.
   *
   */
  readonly updatePreferences: SettingsSectionProps["updatePreferences"];
}) {
  const { t } = useNexSignVaultTranslation();
  const headingId = `settings-${definition.id}-title`;

  return (
    <section
      aria-labelledby={headingId}
      className="settings-section"
      id={`settings-${definition.id}`}
    >
      <header className="settings-section-header">
        <h2 id={headingId}>{t(definition.titleKey)}</h2>
        <p>{t(definition.descriptionKey)}</p>
      </header>
      <div className="settings-section-content">
        {createElement(definition.component, {
          preferences,
          updatePreferences,
        })}
      </div>
    </section>
  );
}
