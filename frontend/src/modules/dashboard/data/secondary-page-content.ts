import { AppSections, type SecondarySection } from "@/app/navigation.js";
import type { NexSignVaultTranslationKey } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Identifies the published-template status translation.
 *
 * @remarks
 * Several demonstration template entries share this key.
 *
 */
const templatePublishedStatusKey: NexSignVaultTranslationKey =
  "secondary:templates.published";
/**
 * Identifies the recent-contact status translation.
 *
 * @remarks
 * Several demonstration contact entries share this key.
 *
 */
const contactRecentStatusKey: NexSignVaultTranslationKey =
  "secondary:contacts.recent";

/**
 * Describes a row on a secondary page.
 *
 * @remarks
 * Each visible text field is represented by a translation key.
 *
 */
export interface SecondaryPageEntry {
  /**
   * Identifies the title translation.
   *
   * @remarks
   * The key is resolved when the content is rendered.
   *
   */
  readonly titleKey: NexSignVaultTranslationKey;
  /**
   * Identifies the entry metadata translation.
   *
   * @remarks
   * The key supplies the supporting text for a row.
   *
   */
  readonly metaKey: NexSignVaultTranslationKey;
  /**
   * Identifies the entry status translation.
   *
   * @remarks
   * The key supplies the status displayed for a row.
   *
   */
  readonly statusKey: NexSignVaultTranslationKey;
}

/**
 * Describes the content of a secondary page.
 *
 * @remarks
 * The page combines translated heading and action text with a list of entries.
 *
 */
export interface SecondaryPageContent {
  /**
   * Identifies the eyebrow translation.
   *
   * @remarks
   * The key supplies the label above the page title.
   *
   */
  readonly eyebrowKey: NexSignVaultTranslationKey;
  /**
   * Identifies the title translation.
   *
   * @remarks
   * The key is resolved when the content is rendered.
   *
   */
  readonly titleKey: NexSignVaultTranslationKey;
  /**
   * Identifies the page description translation.
   *
   * @remarks
   * The key supplies supporting text below the title.
   *
   */
  readonly descriptionKey: NexSignVaultTranslationKey;
  /**
   * Identifies the primary action translation.
   *
   * @remarks
   * The key supplies the action button label.
   *
   */
  readonly primaryActionKey: NexSignVaultTranslationKey;
  /**
   * Lists the entries shown on the page.
   *
   * @remarks
   * Each row contains keys for its title, metadata, and status.
   *
   */
  readonly entries: readonly SecondaryPageEntry[];
}

/**
 * Maps secondary sections to demonstration page content.
 *
 * @remarks
 * The content is selected using the active secondary section.
 *
 */
export const secondaryPageContent: Record<
  SecondarySection,
  SecondaryPageContent
> = {
  [AppSections.Documents]: {
    eyebrowKey: "secondary:documents.eyebrow",
    titleKey: "secondary:documents.title",
    descriptionKey: "secondary:documents.description",
    primaryActionKey: "secondary:documents.primaryAction",
    entries: [
      {
        titleKey: "secondary:documents.fileAgreement",
        metaKey: "secondary:documents.fileAgreementMeta",
        statusKey: "secondary:documents.fileAgreementStatus",
      },
      {
        titleKey: "secondary:documents.fileConfidentiality",
        metaKey: "secondary:documents.fileConfidentialityMeta",
        statusKey: "secondary:documents.fileConfidentialityStatus",
      },
      {
        titleKey: "secondary:documents.fileProposal",
        metaKey: "secondary:documents.fileProposalMeta",
        statusKey: "secondary:documents.fileProposalStatus",
      },
    ],
  },
  [AppSections.Templates]: {
    eyebrowKey: "secondary:templates.eyebrow",
    titleKey: "secondary:templates.title",
    descriptionKey: "secondary:templates.description",
    primaryActionKey: "secondary:templates.primaryAction",
    entries: [
      {
        titleKey: "secondary:templates.agreement",
        metaKey: "secondary:templates.agreementMeta",
        statusKey: templatePublishedStatusKey,
      },
      {
        titleKey: "secondary:templates.confidentiality",
        metaKey: "secondary:templates.confidentialityMeta",
        statusKey: templatePublishedStatusKey,
      },
      {
        titleKey: "secondary:templates.proposal",
        metaKey: "secondary:templates.proposalMeta",
        statusKey: "secondary:templates.draft",
      },
    ],
  },
  [AppSections.Contacts]: {
    eyebrowKey: "secondary:contacts.eyebrow",
    titleKey: "secondary:contacts.title",
    descriptionKey: "secondary:contacts.description",
    primaryActionKey: "secondary:contacts.primaryAction",
    entries: [
      {
        titleKey: "secondary:contacts.mariana",
        metaKey: "secondary:contacts.marianaMeta",
        statusKey: contactRecentStatusKey,
      },
      {
        titleKey: "secondary:contacts.rafael",
        metaKey: "secondary:contacts.rafaelMeta",
        statusKey: contactRecentStatusKey,
      },
      {
        titleKey: "secondary:contacts.ana",
        metaKey: "secondary:contacts.anaMeta",
        statusKey: contactRecentStatusKey,
      },
    ],
  },
};

/**
 * Maps secondary sections to simulation message keys.
 *
 * @remarks
 * The page resolves the selected key when displaying the simulated action.
 *
 */
export const secondaryPageSimulationMessageKeys: Record<
  SecondarySection,
  NexSignVaultTranslationKey
> = {
  [AppSections.Documents]: "secondary:documents.libraryDescription",
  [AppSections.Templates]: "secondary:templates.simulationMessage",
  [AppSections.Contacts]: "secondary:contacts.simulationMessage",
};
