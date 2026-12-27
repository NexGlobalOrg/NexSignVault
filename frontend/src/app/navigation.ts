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
   * @remarks Contacts use their own contract-backed resource page.
   *
   */
  Contacts = "contacts",
  /**
   * Identifies the documents section.
   *
   * @remarks Documents use their own contract-backed resource page.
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
   * Identifies the advanced settings section.
   *
   * @remarks Settings owns modular application preferences such as language and theme.
   *
   */
  Settings = "settings",
  /**
   * Identifies the templates section.
   *
   * @remarks Templates use their own contract-backed resource page.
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
 * Canonical paths for the sections currently implemented by the shell.
 *
 * @remarks
 * Planned product destinations are deliberately not advertised as routes.
 *
 */
export const sectionPaths: Readonly<Record<Section, string>> = {
  [AppSections.Overview]: "/dashboard",
  [AppSections.Settings]: "/settings",
  [AppSections.Envelopes]: "/envelopes",
  [AppSections.Documents]: "/documents",
  [AppSections.Templates]: "/templates",
  [AppSections.Contacts]: "/contacts",
};

/**
 * Resolves a browser pathname without changing its query or fragment.
 *
 * @remarks
 * The application root opens the overview; unknown paths remain unresolved.
 *
 * @param pathname - Current browser pathname.
 *
 * @returns The matching section, or null for an unsupported path.
 *
 */
export function resolveSection(pathname: string): Section | null {
  const canTrimSlash = pathname.length > 1;
  const path = canTrimSlash ? pathname.replace(/\/$/, "") : pathname;
  const isRoot = path === "/";
  if (isRoot) return AppSections.Overview;
  return (
    Object.values(AppSections).find(
      (section) => sectionPaths[section] === path,
    ) ?? null
  );
}

/**
 * Represents a contract-backed resource section.
 *
 * @remarks
 * Resource sections have dedicated domain presentation modules.
 *
 */
export type ResourceSection = Exclude<
  Section,
  AppSections.Overview | AppSections.Settings | AppSections.Envelopes
>;

/**
 * Checks whether a section uses resource-management presentation.
 *
 * @remarks
 * Documents, templates, and contacts have dedicated resource pages.
 *
 * @param section - Section identifier to classify.
 *
 * @returns Whether the section is a resource section.
 *
 */
export function isResourceSection(
  section: Section,
): section is ResourceSection {
  const isOverview = section === AppSections.Overview;
  const isSettingsSection = section === AppSections.Settings;
  const isEnvelopeSection = section === AppSections.Envelopes;
  return !isOverview && !isSettingsSection && !isEnvelopeSection;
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
