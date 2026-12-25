/**
 * Identifies the sections available in the application navigation.
 *
 * @remarks
 * These values are used as section identifiers rather than display labels.
 *
 */
export enum AppSections {
  /**
   * Identifies the contacts section.
   *
   * @remarks
   * Contacts use the shared secondary-page presentation.
   *
   */
  Contacts = "contacts",
  /**
   * Identifies the documents section.
   *
   * @remarks
   * Documents use the shared secondary-page presentation.
   *
   */
  Documents = "documents",
  /**
   * Identifies the envelopes section.
   *
   * @remarks
   * Envelopes use the dedicated envelope listing.
   *
   */
  Envelopes = "envelopes",
  /**
   * Identifies the overview section.
   *
   * @remarks
   * Overview uses the dedicated dashboard.
   *
   */
  Overview = "overview",
  /**
   * Identifies the templates section.
   *
   * @remarks
   * Templates use the shared secondary-page presentation.
   *
   */
  Templates = "templates",
}

/**
 * Represents any navigable application section.
 *
 * @remarks
 * Section identifiers are defined by the navigation enum.
 *
 */
export type Section = AppSections;

/**
 * Represents a section other than overview or envelopes.
 *
 * @remarks
 * These sections share the secondary-page presentation.
 *
 */
export type SecondarySection = Exclude<
  Section,
  AppSections.Overview | AppSections.Envelopes
>;

/**
 * Checks whether a section uses the secondary-page presentation.
 *
 * @remarks
 * Overview and envelopes have dedicated pages.
 *
 * @param section - Section identifier to classify.
 *
 * @returns Whether the section is neither overview nor envelopes.
 *
 */
export function isSecondarySection(
  section: Section,
): section is SecondarySection {
  const isOverview = section === AppSections.Overview;
  const isEnvelopeSection = section === AppSections.Envelopes;
  return !isOverview && !isEnvelopeSection;
}

/**
 * Identifies the currently selected application overlay.
 *
 * @remarks
 * A null value indicates that no overlay is selected.
 *
 */
export type Overlay =
  "detail" | "new" | "notifications" | "profile" | "workspace" | null;
