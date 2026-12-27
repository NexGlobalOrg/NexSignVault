import type { SessionPreferences } from "@nexsignvault/validation/session";

/**
 * Display-only identity and active workspace values used by application chrome.
 *
 * @remarks
 * This model excludes transport metadata and internal role, plan, and
 * permission values from presentation components.
 *
 */
export interface SessionViewModel {
  /**
   * User identity fields rendered in the profile and dashboard.
   *
   * @remarks
   * All values are derived from a validated current-session response.
   *
   */
  readonly user: {
    /**
     * User's localized first-name source.
     *
     * @remarks
     * The app uses it for personalized greetings without hardcoded identities.
     *
     */
    readonly firstName: string;
    /**
     * Full display name returned by the session service.
     *
     * @remarks
     * The profile surface renders this value when session data is available.
     *
     */
    readonly displayName: string;
    /**
     * Authenticated account email.
     *
     * @remarks
     * The profile surface renders this value with the user's display name.
     *
     */
    readonly email: string;
    /**
     * Compact initials suitable for avatar fallbacks.
     *
     * @remarks
     * Sidebar and profile controls use this when no avatar image is available.
     *
     */
    readonly initials: string;
  };
  /**
   * Active workspace labels rendered in the application chrome.
   *
   * @remarks
   * Workspace identifiers remain available for accessible selection state.
   *
   */
  readonly activeWorkspace: {
    /**
     * Workspace identifier used for accessible selection state.
     *
     * @remarks
     * The identifier remains available to future workspace-selection actions.
     *
     */
    readonly id: string;
    /**
     * Workspace name displayed in navigation.
     *
     * @remarks
     * Sidebar and breadcrumb labels use the same active workspace value.
     *
     */
    readonly name: string;
    /**
     * Compact initials suitable for workspace avatars.
     *
     * @remarks
     * The sidebar displays these initials in the workspace avatar.
     *
     */
    readonly initials: string;
    /**
     * Organization name displayed with the workspace.
     *
     * @remarks
     * The workspace switcher uses this as its secondary label.
     *
     */
    readonly organizationName: string;
  };
  /**
   * Workspaces authorized for the current authenticated session.
   *
   * @remarks
   * The workspace menu uses this list to present real switch targets.
   *
   */
  readonly workspaces: readonly {
    /**
     * Stable workspace identifier used for runtime scope changes.
     *
     * @remarks
     * It becomes the workspace cache key and HTTP header scope.
     *
     */
    readonly id: string;
    /**
     * Workspace label displayed in the switcher.
     *
     * @remarks
     * The name comes from the validated session contract.
     *
     */
    readonly name: string;
    /**
     * Workspace initials displayed in its avatar.
     *
     * @remarks
     * These values remain derived from session data.
     *
     */
    readonly initials: string;
    /**
     * Organization label displayed below the workspace name.
     *
     * @remarks
     * It provides a stable secondary line in the switcher.
     *
     */
    readonly organizationName: string;
  }[];
  /**
   * Validated authenticated-user presentation preferences.
   *
   * @remarks
   * Settings and timezone formatting use the preference returned by the session
   * API; it is user-scoped and remains consistent across workspace switches.
   *
   */
  readonly preferences: SessionPreferences;
}
