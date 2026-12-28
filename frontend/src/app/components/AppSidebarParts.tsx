import { Button, Icon, IconButton, Skeleton, useTheme } from "@nex-ui/react";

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
   * Callback requesting sidebar closure.
   *
   * @remarks
   * The collapse control invokes this callback.
   *
   */
  readonly onCloseSidebar: () => void;
}

/**
 * Preserves compact identity geometry while session data is unavailable.
 *
 * @remarks
 * The parent control supplies the localized accessible loading label.
 *
 * @param props - Placeholder shape and copy layout.
 *
 * @param props.profile - Whether the avatar represents a person.
 *
 * @returns Decorative placeholders for an avatar and two text lines.
 *
 */
function SessionIdentityPlaceholder({
  profile,
}: {
  /**
   * Whether this placeholder represents a person.
   *
   * @remarks
   * Person avatars use the circular skeleton shape.
   *
   */
  readonly profile: boolean;
}) {
  return (
    <>
      <Skeleton
        height="32px"
        shape={profile ? "circular" : "rectangular"}
        width="32px"
      />
      <span className={profile ? "profile-copy" : "workspace-copy"}>
        <Skeleton className="identity-skeleton-line" width="85%" />
        <Skeleton
          className="identity-skeleton-line identity-skeleton-line-secondary"
          width="65%"
        />
      </span>
    </>
  );
}

/**
 * Shows the current workspace or its pending placeholder.
 *
 * @remarks
 * The parent owns session status and accessible labelling.
 *
 * @param props - Session data and pending state.
 *
 * @param props.session - Current session, when available.
 *
 * @param props.isPending - Whether session data is being loaded.
 *
 * @param props.loadingLabel - Localized fallback for missing workspace data.
 *
 * @param props.scopeLabel - Localized organization fallback.
 *
 * @returns Workspace identity or decorative placeholders.
 *
 */
function WorkspaceSwitcherContent({
  isPending,
  loadingLabel,
  scopeLabel,
  session,
}: {
  /**
   * Current session data, when available.
   *
   * @remarks The workspace details originate from this validated session.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Whether session data is pending.
   *
   * @remarks Pending content uses decorative placeholders.
   *
   */
  readonly isPending: boolean;
  /**
   * Localized missing-workspace label.
   *
   * @remarks Used if no workspace data is available after loading.
   *
   */
  readonly loadingLabel: string;
  /**
   * Localized missing-organization label.
   *
   * @remarks Used if no organization data is available after loading.
   *
   */
  readonly scopeLabel: string;
}) {
  if (isPending) return <SessionIdentityPlaceholder profile={false} />;
  return (
    <>
      <span className="workspace-avatar">
        {session?.activeWorkspace.initials ?? "—"}
      </span>
      <span className="workspace-copy">
        <strong>{session?.activeWorkspace.name ?? loadingLabel}</strong>
        <small>{session?.activeWorkspace.organizationName ?? scopeLabel}</small>
      </span>
    </>
  );
}

/**
 * Shows the active workspace identity and requests workspace selection.
 *
 * @remarks
 * Its expanded state reflects whether the workspace popover is open.
 *
 * @param props - Switcher state and callback.
 *
 * @param props.isOpen - Whether the workspace popover is open.
 *
 * @param props.isSessionError - Whether session loading failed.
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
  isSessionError,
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
   * Whether the session request failed rather than remaining pending.
   *
   * @remarks
   * Failed requests retain the existing fallback instead of a skeleton.
   *
   */
  readonly isSessionError: boolean;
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
  const isPending = session === undefined && !isSessionError;
  const loadingLabel = t("common:workspace.loading");

  return (
    <Button
      aria-busy={isPending}
      aria-label={isPending ? loadingLabel : undefined}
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
      <WorkspaceSwitcherContent
        isPending={isPending}
        loadingLabel={loadingLabel}
        scopeLabel={t("common:workspace.scope")}
        session={session}
      />
      <Icon className="workspace-chevron" name="chevrons-up-down" size={15} />
    </Button>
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
 * @returns Interactive profile trigger that exposes account and preference controls.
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
  const isPending = session === undefined && !isSessionError;

  return (
    <Button
      aria-busy={isPending}
      aria-label={isPending ? profile.displayName : undefined}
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
      {isPending ? (
        <SessionIdentityPlaceholder profile />
      ) : (
        <>
          <span className="profile-avatar">{profile.initials}</span>
          <span className="profile-copy">
            <strong>{profile.displayName}</strong>
            <small>{profile.email}</small>
          </span>
        </>
      )}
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
 * The horizontal logo follows the resolved theme and names the brand link
 * surface for assistive technology.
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
        alt="NexSignVault"
        className="brand-logo"
        height={33}
        src={`/branding/nexsignvault-logo-${resolvedTheme}.svg`}
        width={132}
      />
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
        isSessionError={isSessionError}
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
