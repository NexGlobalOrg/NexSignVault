import { Button, Card, Icon, IconButton, useTheme } from "@nex-ui/react";

import { AppSidebarNavigation } from "@/app/components/AppSidebarNavigation.js";
import { popoverElementIds } from "@/app/components/TopbarActions.js";
import type { Overlay, Section } from "@/app/navigation.js";
import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Sidebar state and callbacks shared with its composition.
 *
 * @remarks
 * Overlay and section state remain owned by the application shell.
 *
 */
export interface SidebarPartsProps {
  /**
   * Session identity rendered in workspace and profile controls.
   *
   * @remarks
   * The shell provides validated session data after its HTTP request succeeds.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Selected application overlay.
   *
   * @remarks
   * The sidebar derives its expanded workspace and profile states from this.
   *
   */
  readonly overlay: Overlay;
  /**
   * Active application section.
   *
   * @remarks
   * Navigation uses this value to identify the selected destination.
   *
   */
  readonly section: Section;
  /**
   * Whether the session request failed.
   *
   * @remarks
   * The profile summary displays a localized retry state on failure.
   *
   */
  readonly isSessionError: boolean;
  /**
   * Pending envelope count displayed by navigation.
   *
   * @remarks
   * Navigation uses this value for the pending-envelope badge.
   *
   */
  readonly pendingCount: number;
  /**
   * Callback requesting an overlay toggle.
   *
   * @remarks
   * Profile and workspace controls provide their activating elements.
   *
   */
  readonly onToggleOverlay: (
    overlay: Exclude<Overlay, null>,
    anchorElement: HTMLElement,
  ) => void;
  /**
   * Callback requesting section navigation.
   *
   * @remarks
   * Navigation invokes this after a destination is selected.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Callback displaying a toast for planned actions.
   *
   * @remarks
   * The shell owns the feedback surface used by sidebar actions.
   *
   */
  readonly onToast: (message: string) => void;
  /**
   * Callback requesting sidebar closure.
   *
   * @remarks
   * The collapse control invokes this callback.
   *
   */
  readonly onCloseSidebar: () => void;
}

/**
 * Renders the workspace switcher.
 *
 * @remarks
 * Its expanded state reflects whether the workspace popover is open.
 *
 * @param props - Switcher state and callback.
 *
 * @param props.isOpen - Whether the workspace popover is open.
 *
 * @param props.onToggle - Popover toggle callback.
 *
 * @param props.session - Session-provided workspace presentation.
 *
 * @returns The rendered workspace switcher.
 *
 */
function WorkspaceSwitcher({
  isOpen,
  onToggle,
  session,
}: {
  /**
   * Whether the workspace popover is open.
   *
   * @remarks
   * The switcher reflects this state to assistive technology.
   *
   */
  readonly isOpen: boolean;
  /**
   * Callback toggling the workspace popover.
   *
   * @remarks
   * The workspace switcher passes its button as the overlay anchor.
   *
   */
  readonly onToggle: (anchorElement: HTMLButtonElement) => void;
  /**
   * Session-provided workspace presentation.
   *
   * @remarks
   * Active workspace labels come from the HTTP-backed session.
   *
   */
  readonly session: SessionViewModel | undefined;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <Button
      aria-controls={isOpen ? popoverElementIds.workspace : undefined}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className="workspace-switcher"
      contentLayout="custom"
      onClick={(event) => {
        onToggle(event.currentTarget);
      }}
      variant="ghost"
    >
      <span className="workspace-avatar">
        {session?.activeWorkspace.initials ?? "—"}
      </span>
      <span className="workspace-copy">
        <strong>
          {session?.activeWorkspace.name ?? t("common:workspace.loading")}
        </strong>
        <small>
          {session?.activeWorkspace.organizationName ??
            t("common:workspace.scope")}
        </small>
      </span>
      <Icon className="workspace-chevron" name="chevrons-up-down" size={15} />
    </Button>
  );
}

/**
 * Renders the sidebar's support link.
 *
 * @remarks
 * The link retains its existing demonstration-only presentation.
 *
 * @returns The support card.
 *
 */
function SidebarHelpCard() {
  const { t } = useNexSignVaultTranslation();

  return (
    <Card className="help-card">
      <span className="help-icon">
        <Icon name="circle-help" size={16} />
      </span>
      <div>
        <strong>{t("navigation:helpPrompt")}</strong>
        <span>{t("navigation:helpCenter")}</span>
      </div>
      <Icon name="arrow-up-right" size={14} />
    </Card>
  );
}

/**
 * Renders the sidebar profile trigger.
 *
 * @remarks
 * Its label remains tied to the session query's settled state.
 *
 * @param props - Profile trigger state and callback.
 *
 * @param props.isOpen - Whether the profile dialog is open.
 *
 * @param props.onProfile - Callback opening the profile menu.
 *
 * @param props.session - Session-provided user presentation.
 *
 * @param props.isSessionError - Whether session loading failed.
 *
 * @returns The profile button.
 *
 */
function SidebarProfileButton({
  isOpen,
  onProfile,
  session,
  isSessionError,
}: {
  /**
   * Whether the profile dialog is open.
   *
   * @remarks
   * The profile trigger reflects the current overlay state.
   *
   */
  readonly isOpen: boolean;
  /**
   * Callback opening the profile menu.
   *
   * @remarks
   * The profile switcher passes its button as the overlay anchor.
   *
   */
  readonly onProfile: (anchorElement: HTMLButtonElement) => void;
  /**
   * Session-provided user presentation.
   *
   * @remarks
   * The profile control displays the current user's identity.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Whether session loading failed.
   *
   * @remarks
   * The control displays an error label while the request can be retried.
   *
   */
  readonly isSessionError: boolean;
}) {
  const { t } = useNexSignVaultTranslation();
  const profile = getSidebarProfilePresentation(session, isSessionError, t);

  return (
    <Button
      aria-controls={isOpen ? popoverElementIds.profile : undefined}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className="profile-switcher"
      contentLayout="custom"
      onClick={(event) => {
        onProfile(event.currentTarget);
      }}
      variant="ghost"
    >
      <span className="profile-avatar">{profile.initials}</span>
      <span className="profile-copy">
        <strong>{profile.displayName}</strong>
        <small>{profile.email}</small>
      </span>
      <Icon name="more-horizontal" size={18} />
    </Button>
  );
}

/**
 * Display values for the compact sidebar profile button.
 *
 * @remarks
 * These fields are resolved from the HTTP-backed session and its query state.
 *
 */
interface SidebarProfilePresentation {
  /**
   * Avatar initials or the neutral fallback marker.
   *
   * @remarks
   * The sidebar displays these characters inside the profile avatar.
   *
   */
  readonly initials: string;
  /**
   * User name or localized session state label.
   *
   * @remarks
   * The label distinguishes loading and recoverable error states.
   *
   */
  readonly displayName: string;
  /**
   * Account email or an empty value while loading.
   *
   * @remarks
   * The compact summary does not show stale identity during a pending request.
   *
   */
  readonly email: string;
}

/**
 * Resolves the values shown in the sidebar's compact profile control.
 *
 * @remarks
 * Keeping session fallbacks out of the JSX keeps its rendering path simple.
 *
 * @param session - Current session presentation data.
 *
 * @param isSessionError - Whether session loading failed.
 *
 * @param translate - Translation function for the fallback label.
 *
 * @returns Avatar initials, profile label, and email.
 *
 */
function getSidebarProfilePresentation(
  session: SessionViewModel | undefined,
  isSessionError: boolean,
  translate: ReturnType<typeof useNexSignVaultTranslation>["t"],
): SidebarProfilePresentation {
  const displayName = session?.user.displayName;
  const hasDisplayName = displayName !== undefined;
  const fallbackName = isSessionError
    ? translate("common:profile.loadError")
    : translate("common:profile.loading");

  return {
    initials: session?.user.initials ?? "—",
    displayName: hasDisplayName ? displayName : fallbackName,
    email: session?.user.email ?? "",
  };
}

/**
 * Renders the sidebar support and profile controls.
 *
 * @remarks
 * The profile switcher invokes the supplied callback.
 *
 * @param props - Footer state and callback.
 *
 * @param props.isOpen - Whether the profile dialog is open.
 *
 * @param props.onProfile - Profile menu callback.
 *
 * @param props.session - Session data displayed in the profile summary.
 *
 * @param props.isSessionError - Whether session loading failed.
 *
 * @returns The rendered sidebar footer.
 *
 */
function SidebarFooter({
  isOpen,
  onProfile,
  session,
  isSessionError,
}: {
  /**
   * Whether the profile dialog is open.
   *
   * @remarks
   * The profile trigger reflects the current overlay state.
   *
   */
  readonly isOpen: boolean;
  /**
   * Callback opening the profile menu.
   *
   * @remarks
   * The profile switcher passes its button as the overlay anchor.
   *
   */
  readonly onProfile: (anchorElement: HTMLButtonElement) => void;
  /**
   * Session data displayed in the profile summary.
   *
   * @remarks
   * The sidebar profile summary uses the active user identity.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Whether session loading failed.
   *
   * @remarks
   * The summary switches to localized retry feedback when true.
   *
   */
  readonly isSessionError: boolean;
}) {
  return (
    <div className="sidebar-bottom">
      <SidebarHelpCard />
      <SidebarProfileButton
        isOpen={isOpen}
        isSessionError={isSessionError}
        onProfile={onProfile}
        session={session}
      />
    </div>
  );
}

/**
 * Renders the sidebar brand and collapse control.
 *
 * @remarks
 * The symbol follows the resolved theme and the wordmark remains accessible
 * text.
 *
 * @param props - Brand state and callbacks.
 *
 * @param props.onClose - Sidebar close callback.
 *
 * @returns The brand and collapse controls.
 *
 */
function SidebarBrand({
  onClose,
}: {
  /**
   * Sidebar close callback.
   *
   * @remarks
   * The collapse control invokes this callback.
   *
   */
  readonly onClose: () => void;
}) {
  const { t } = useNexSignVaultTranslation();
  const { resolvedTheme } = useTheme();

  return (
    <div className="brand-row">
      <img
        alt=""
        aria-hidden="true"
        className="brand-mark"
        height={24}
        src={`/branding/nexsignvault-symbol-${resolvedTheme}.svg`}
        width={24}
      />
      <span className="brand-name">NexSignVault</span>
      <IconButton
        label={t("common:app.collapseMenu")}
        className="sidebar-collapse"
        icon="chevron-left"
        onClick={onClose}
      />
    </div>
  );
}

/**
 * Renders the sidebar contents using shell-owned state.
 *
 * @remarks
 * Navigation and overlay ownership remain in the application shell.
 *
 * @param props - Sidebar state and callbacks.
 *
 * @returns The sidebar's interactive contents.
 *
 */
export function SidebarContents(props: SidebarPartsProps) {
  const {
    overlay,
    pendingCount,
    section,
    session,
    isSessionError,
    onCloseSidebar,
    onNavigate,
    onToggleOverlay,
  } = props;
  const isWorkspaceOpen = overlay === "workspace";
  const isProfileOpen = overlay === "profile";

  return (
    <>
      <SidebarBrand onClose={onCloseSidebar} />
      <WorkspaceSwitcher
        isOpen={isWorkspaceOpen}
        session={session}
        onToggle={(anchorElement) => {
          onToggleOverlay("workspace", anchorElement);
        }}
      />
      <AppSidebarNavigation
        onNavigate={onNavigate}
        pendingCount={pendingCount}
        section={section}
      />
      <SidebarFooter
        isOpen={isProfileOpen}
        isSessionError={isSessionError}
        session={session}
        onProfile={(anchorElement) => {
          onToggleOverlay("profile", anchorElement);
        }}
      />
    </>
  );
}
