import { AppSections, type Section } from "@/app/navigation.js";
import type { NexSignVaultTranslationKey } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Maps navigation sections to their localized labels.
 *
 * @remarks
 * Every section identifier has a corresponding translation key.
 *
 */
export const appSectionTranslationKeys: Record<
  Section,
  NexSignVaultTranslationKey
> = {
  [AppSections.Contacts]: "navigation:sections.contacts",
  [AppSections.Documents]: "navigation:sections.documents",
  [AppSections.Envelopes]: "navigation:sections.envelopes",
  [AppSections.Overview]: "navigation:sections.overview",
  [AppSections.Settings]: "navigation:sections.settings",
  [AppSections.Templates]: "navigation:sections.templates",
};
