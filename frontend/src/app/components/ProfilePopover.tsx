import { Button, Icon, Popover } from "@nex-ui/react";

import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Describes callbacks used by the profile popover.
 *
 * @remarks
 * Presentation actions delegate closure and notification behavior to the app.
 *
 */
interface ProfilePopoverProps {
  /**
   * Element that activated the profile menu.
   *
   * @remarks
   * Nex UI uses it to position the popover and restore focus.
   *
   */
  readonly anchorElement: HTMLElement;
  /**
   * Whether the selected menu remains visible.
   *
   * @remarks
   * The application shell keeps it mounted while its exit completes.
   *
   */
  readonly isOpen: boolean;
  /**
   * Callback invoked after the menu's exit transition.
   *
   * @remarks
   * The application shell removes the selected overlay from this callback.
   *
   */
  readonly onExitComplete: () => void;
  /**
   * Requests that the open profile dialog closes.
   *
   * @remarks
   * The shared popover invokes this callback on dismissal.
   *
   */
  readonly onClose: () => void;
  /**
   * Current session identity and workspace presentation.
   *
   * @remarks
   * These values are displayed only after the session request succeeds.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Whether session loading failed.
   *
   * @remarks
   * The popover presents a localized recovery action in this state.
   *
   */
  readonly isSessionError: boolean;
  /**
   * Whether the current-session request is actively fetching.
   *
   * @remarks
   * The retry action shows loading state and rejects duplicate activation.
   *
   */
  readonly isSessionFetching: boolean;
  /**
   * Callback retrying a failed session request.
   *
   * @remarks
   * The retry action delegates request behavior to the query hook.
   *
   */
  readonly onRetrySession: () => void;
  /**
   * Opens the dedicated settings page.
   *
   * @remarks
   * The profile popup no longer owns preference controls; it only links to
   * the modular settings page.
   *
   */
  readonly onOpenSettings: () => void;
}

/**
 * Resolves the profile heading from loaded session data and query state.
 *
 * @remarks
 * The helper keeps fallback selection independent from the popover markup.
 *
 * @param session - Current session presentation model.
 *
 * @param isSessionError - Whether session loading failed.
 *
 * @param translate - Translation function for the fallback labels.
 *
 * @returns The localized name or session state label.
 *
 */
function getProfileDisplayName(
  session: SessionViewModel | undefined,
  isSessionError: boolean,
  translate: ReturnType<typeof useNexSignVaultTranslation>["t"],
): string {
  const displayName = session?.user.displayName;
  const hasDisplayName = displayName !== undefined;
  if (hasDisplayName) {
    return displayName;
  }

  return translate(
    isSessionError ? "common:profile.loadError" : "common:profile.loading",
  );
}

/**
 * Renders the profile menu heading from the loaded session identity.
 *
 * @remarks
 * The heading is separated from the popover markup so fallback label selection
 * stays independent from the menu composition.
 *
 * @param props - Session identity and session loading state.
 *
 * @param props.isSessionError - Whether session loading failed.
 *
 * @param props.session - Current session presentation model.
 *
 * @returns The heading with avatar, display name, and email address.
 *
 */
function ProfileMenuHeading({
  isSessionError,
  session,
}: Pick<ProfilePopoverProps, "isSessionError" | "session">) {
  const { t } = useNexSignVaultTranslation();
  return (
    <div className="profile-menu-heading">
      <span className="profile-avatar">{session?.user.initials ?? "—"}</span>
      <div>
        <strong id="profile-popover-title">
          {getProfileDisplayName(session, isSessionError, t)}
        </strong>
        <small>{session?.user.email ?? ""}</small>
      </div>
    </div>
  );
}

/**
 * Renders the settings shortcut inside the profile popup.
 *
 * @remarks
 * Preference controls live on the dedicated settings page; this popup only
 * links to it without owning configuration state.
 *
 * @param props - Settings navigation callback.
 *
 * @param props.onOpenSettings - Callback opening the settings page.
 *
 * @returns A full-width navigation action labelled for settings.
 *
 */
function ProfileSettingsLink({
  onOpenSettings,
}: {
  /**
   * Callback opening the settings page.
   *
   * @remarks
   * The application shell closes the popup and navigates to `/settings`.
   *
   */
  readonly onOpenSettings: () => void;
}) {
  const { t } = useNexSignVaultTranslation();
  return (
    <Button
      className="profile-settings-link"
      contentLayout="custom"
      onClick={onOpenSettings}
      size="sm"
      type="button"
      variant="ghost"
    >
      <Icon aria-hidden="true" name="settings" size={16} />
      <span>{t("navigation:sections.settings")}</span>
    </Button>
  );
}

/**
 * Renders the profile menu popover.
 *
 * @remarks
 * The popup presents session identity, recovery, and a shortcut to the
 * dedicated settings page; it does not host preference controls.
 *
 * @param props - Popover closure and navigation callbacks.
 *
 * @param props.anchorElement - Button that opened the profile menu.
 *
 * @param props.onClose - Callback used to close the popover.
 *
 * @param props.onExitComplete - Callback after the exit transition.
 *
 * @param props.isOpen - Whether the popover is visible.
 *
 * @param props.isSessionError - Whether session loading failed.
 *
 * @param props.isSessionFetching - Whether the session request is fetching.
 *
 * @param props.onOpenSettings - Callback opening the dedicated settings page.
 *
 * @param props.onRetrySession - Callback retrying session loading.
 *
 * @param props.session - Session presentation data for the profile heading.
 *
 * @returns The rendered profile menu.
 *
 */
export function ProfilePopover({
  anchorElement,
  isSessionError,
  isSessionFetching,
  isOpen,
  onClose,
  onExitComplete,
  onOpenSettings,
  onRetrySession,
  session,
}: ProfilePopoverProps) {
  const { t } = useNexSignVaultTranslation();

  return (
    <Popover
      align="end"
      anchorElement={anchorElement}
      className="profile-popover"
      id="profile-popover"
      labelledBy="profile-popover-title"
      onClose={onClose}
      onExitComplete={onExitComplete}
      open={isOpen}
    >
      <ProfileMenuHeading isSessionError={isSessionError} session={session} />
      {isSessionError && (
        <div className="profile-session-error" role="alert">
          <span>{t("common:profile.loadErrorDetail")}</span>
          <Button
            loading={isSessionFetching}
            loadingLabel={t("common:profile.retrying")}
            onClick={onRetrySession}
            size="sm"
            type="button"
            variant="ghost"
          >
            {t("common:profile.retry")}
          </Button>
        </div>
      )}
      <ProfileSettingsLink onOpenSettings={onOpenSettings} />
    </Popover>
  );
}
