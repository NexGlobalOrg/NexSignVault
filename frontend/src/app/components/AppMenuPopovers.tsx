import { Button, EmptyState, Icon, Popover } from "@nex-ui/react";

import { ProfilePopover } from "@/app/components/ProfilePopover.js";
import { AppSections, type Section } from "@/app/navigation.js";
import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Describes callbacks and trigger state shared by menu popovers.
 *
 * @remarks
 * The application shell owns the anchor and overlay callbacks.
 *
 */
export interface AppMenuPopoverProps {
  /**
   * Updates the persisted session language preference.
   *
   * @remarks
   * Profile preferences call the session HTTP port through this callback.
   *
   */
  readonly updateLanguage: (language: "en" | "pt-BR") => Promise<boolean>;
  /**
   * Validated current-session data for the profile and workspace menus.
   *
   * @remarks
   * Missing data is rendered as a pending or failed state.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Whether the current-session request failed.
   *
   * @remarks
   * The profile menu exposes a retry action when this is true.
   *
   */
  readonly isSessionError: boolean;
  /**
   * Retries the current-session HTTP request.
   *
   * @remarks
   * Profile menu errors use this application-owned callback.
   *
   */
  readonly onRetrySession: () => void;
  /**
   * Element that activated the selected menu.
   *
   * @remarks
   * Nex UI uses it to position the popover and restore focus.
   *
   */
  readonly anchorElement: HTMLElement | null;
  /**
   * Whether the selected menu remains visible.
   *
   * @remarks
   * The shell keeps the menu mounted while its exit transition completes.
   *
   */
  readonly isOpen: boolean;
  /**
   * Callback invoked after the menu's exit transition.
   *
   * @remarks
   * The shell uses it to remove the selected overlay.
   *
   */
  readonly onExitComplete: () => void;
  /**
   * Callback requesting overlay closure.
   *
   * @remarks
   * Each menu popover invokes it when dismissed.
   *
   */
  readonly onClose: () => void;
  /**
   * Callback requesting section navigation.
   *
   * @remarks
   * The notifications popover uses it for its footer action.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Switches the active workspace scope.
   *
   * @remarks
   * The workspace menu invokes this callback with a validated membership ID.
   *
   */
  readonly onSwitchWorkspace: (workspaceId: string) => void;
}

/**
 * Requires an activating element for the selected menu popover.
 *
 * @remarks
 * Missing trigger state indicates a broken application overlay transition.
 *
 * @param anchorElement - Current trigger element or null.
 *
 * @returns The valid trigger element.
 *
 * @throws {Error} When an open popover has no activating element.
 *
 */
function requirePopoverAnchorElement(
  anchorElement: HTMLElement | null,
): HTMLElement {
  if (anchorElement === null) {
    throw new Error(
      "An open application popover requires its activating element.",
    );
  }

  return anchorElement;
}

/**
 * Renders the notifications popover and its navigation action.
 *
 * @remarks
 * The footer closes the popover before navigating to envelopes.
 *
 * @param props - Trigger and application callbacks for notifications.
 *
 * @param props.anchorElement - Element that activated the menu.
 *
 * @param props.onClose - Callback closing the popover.
 *
 * @param props.onExitComplete - Callback after the exit transition.
 *
 * @param props.onNavigate - Callback navigating to a section.
 *
 * @param props.isOpen - Whether the popover is visible.
 *
 * @returns The notifications popover.
 *
 */
function NotificationPopover(
  props: Omit<AppMenuPopoverProps, "anchorElement"> & {
    /**
     * Element that activated the notifications menu.
     *
     * @remarks
     * The popover remains positioned against this trigger.
     *
     */
    readonly anchorElement: HTMLElement;
  },
) {
  const { anchorElement, isOpen, onClose, onExitComplete, onNavigate } = props;

  return (
    <Popover
      align="end"
      anchorElement={anchorElement}
      className="notification-popover"
      id="notifications-popover"
      labelledBy="notifications-popover-title"
      onClose={onClose}
      onExitComplete={onExitComplete}
      open={isOpen}
    >
      <NotificationMenuContent
        {...props}
        anchorElement={anchorElement}
        onClose={onClose}
        onNavigate={onNavigate}
      />
    </Popover>
  );
}

/**
 * Renders the notification menu heading and footer around feature content.
 *
 * @remarks
 * The notification center currently presents a localized empty state.
 *
 * @param props - Notification state and menu callbacks.
 *
 * @returns The notification summary and envelope footer.
 *
 */
function NotificationMenuContent(props: AppMenuPopoverProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <>
      <div className="popover-heading">
        <strong id="notifications-popover-title">
          {t("notifications:title")}
        </strong>
      </div>
      <EmptyState
        className="notification-unavailable"
        title={t("notifications:emptyTitle")}
        detail={t("notifications:emptyDetail")}
      />
      <Button
        className="popover-footer"
        onClick={() => {
          props.onClose();
          props.onNavigate(AppSections.Envelopes);
        }}
        size="sm"
        type="button"
        variant="ghost"
      >
        {t("notifications:viewEnvelopes")} <Icon name="arrow-right" size={14} />
      </Button>
    </>
  );
}

/**
 * Renders a selectable workspace option.
 *
 * @remarks
 * The selected workspace exposes its current state and selection indicator.
 *
 * @param props - Workspace labels, selection state, and optional callback.
 *
 * @param props.initials - Text displayed in the workspace avatar.
 *
 * @param props.name - Workspace name.
 *
 * @param props.description - Supporting workspace status.
 *
 * @param props.isSelected - Whether the option is current.
 *
 * @param props.onSelect - Optional callback selecting an alternative.
 *
 * @returns The workspace option button.
 *
 */
function WorkspaceOption({
  initials,
  name,
  description,
  isSelected,
  onSelect,
}: {
  /**
   * Text displayed in the workspace avatar.
   *
   * @remarks
   * The text is localized by the caller.
   *
   */
  readonly initials: string;
  /**
   * Workspace name.
   *
   * @remarks
   * The text is localized by the caller.
   *
   */
  readonly name: string;
  /**
   * Supporting workspace status.
   *
   * @remarks
   * The text is localized by the caller.
   *
   */
  readonly description: string;
  /**
   * Whether the option is the current workspace.
   *
   * @remarks
   * The value controls its selected appearance and checkmark.
   *
   */
  readonly isSelected: boolean;
  /**
   * Optional callback selecting an alternative workspace.
   *
   * @remarks
   * The current workspace has no selection action.
   *
   */
  readonly onSelect?: () => void;
}) {
  const className = isSelected
    ? "workspace-option selected"
    : "workspace-option";
  return (
    <Button
      aria-pressed={isSelected}
      className={className}
      contentLayout="custom"
      disabled={onSelect === undefined}
      onClick={onSelect}
      variant="ghost"
    >
      <span className="workspace-avatar">{initials}</span>
      <span>
        <strong>{name}</strong>
        <small>{description}</small>
      </span>
      {isSelected && <Icon aria-hidden="true" name="check" size={16} />}
    </Button>
  );
}

/**
 * Renders the workspace selection popover.
 *
 * @remarks
 * The selected option mirrors the active workspace in validated session data.
 *
 * @param props - Trigger and application callbacks for workspaces.
 *
 * @param props.anchorElement - Element that activated the menu.
 *
 * @param props.onClose - Callback closing the popover.
 *
 * @param props.onExitComplete - Callback after the exit transition.
 *
 * @param props.isOpen - Whether the popover is visible.
 *
 * @param props.session - Session data used to mark the active workspace.
 *
 * @param props.onSwitchWorkspace - Switches the active workspace scope.
 *
 * @returns The workspace popover.
 *
 */
function WorkspacePopover({
  anchorElement,
  isOpen,
  onClose,
  onExitComplete,
  session,
  onSwitchWorkspace,
}: Omit<AppMenuPopoverProps, "anchorElement" | "onNavigate"> & {
  /**
   * Element that activated the workspace menu.
   *
   * @remarks
   * The popover remains positioned against this trigger.
   *
   */
  readonly anchorElement: HTMLElement;
}) {
  return (
    <Popover
      anchorElement={anchorElement}
      className="workspace-popover"
      id="workspace-popover"
      labelledBy="workspace-popover-title"
      onClose={onClose}
      onExitComplete={onExitComplete}
      open={isOpen}
    >
      <WorkspacePopoverContent
        onClose={onClose}
        onSwitchWorkspace={onSwitchWorkspace}
        session={session}
      />
    </Popover>
  );
}

/**
 * Creates optional switch props for a workspace membership option.
 *
 * @remarks
 * Active workspaces omit selection callbacks and remain disabled.
 *
 * @param isSelected - Whether this workspace is already active.
 *
 * @param workspaceId - Membership identifier for the switch action.
 *
 * @param onSwitchWorkspace - Runtime workspace-switch callback.
 *
 * @param onClose - Popover close callback.
 *
 * @returns Optional Nex UI selection props.
 *
 */
interface WorkspaceSwitchPropsInput {
  /**
   * Whether this workspace membership is already active.
   *
   * @remarks
   * Active memberships do not expose a selection callback.
   *
   */
  readonly isSelected: boolean;
  /**
   * Stable workspace identifier used for runtime scope.
   *
   * @remarks
   * The identifier comes from the validated session response.
   *
   */
  readonly workspaceId: string;
  /**
   * Application callback that changes the active workspace.
   *
   * @remarks
   * It updates runtime configuration and React query scopes.
   *
   */
  readonly onSwitchWorkspace: (workspaceId: string) => void;
  /**
   * Closes the workspace menu after switching.
   *
   * @remarks
   * It preserves popover exit and focus restoration behavior.
   *
   */
  readonly onClose: () => void;
}

/**
 * Optional selection props for a workspace membership.
 *
 * @remarks
 * Active memberships omit the callback; alternate memberships expose it.
 *
 */
interface WorkspaceSwitchProps {
  /**
   * Selects an alternate workspace and closes the popover.
   *
   * @remarks
   * Active memberships leave this callback absent.
   *
   */
  readonly onSelect?: () => void;
}

/**
 * Creates optional switch props for a workspace membership.
 *
 * @remarks
 * Active memberships omit selection callbacks; alternatives remain enabled.
 *
 * @param input - Selection state and application callbacks.
 *
 * @returns Optional Nex UI selection props.
 *
 */
function createWorkspaceSwitchProps(
  input: WorkspaceSwitchPropsInput,
): WorkspaceSwitchProps {
  const isActiveMembership = input.isSelected;
  if (isActiveMembership) return {};
  const onSelect = switchWorkspaceAndClose(input);
  return { onSelect };
}

/**
 * Creates the callback that switches workspace scope and closes the menu.
 *
 * @remarks
 * It is used only for an alternate, accessible workspace membership.
 *
 * @param input - Workspace identifier and application callbacks.
 *
 * @returns A callback that changes scope and closes the popover.
 *
 */
function switchWorkspaceAndClose(input: WorkspaceSwitchPropsInput): () => void {
  /**
   * Changes workspace scope and closes the workspace popover.
   *
   * @remarks
   * The callback is returned only for alternate memberships.
   *
   * @returns Nothing; application state and popover state are updated.
   *
   */
  function selectWorkspace(): void {
    input.onSwitchWorkspace(input.workspaceId);
    input.onClose();
  }
  return selectWorkspace;
}

/**
 * Renders the selected workspace supplied by the application shell.
 *
 * @remarks
 * The menu uses the active workspace as its selected option.
 *
 * @param props - The current workspace shown in the menu.
 *
 * @param props.session - Session data used to render the selected workspace.
 *
 * @param props.onClose - Closes the workspace popover.
 *
 * @param props.onSwitchWorkspace - Switches the active workspace scope.
 *
 * @returns The translated workspace menu content.
 *
 */
function WorkspacePopoverContent({
  session,
  onClose,
  onSwitchWorkspace,
}: {
  /**
   * Validated session context supplied by the application shell.
   *
   * @remarks
   * Workspace names are not duplicated in presentation resources.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Closes the workspace popover after a switch.
   *
   * @remarks
   * The shell owns popover exit and trigger focus restoration.
   *
   */
  readonly onClose: () => void;
  /**
   * Switches runtime workspace scope through the application state.
   *
   * @remarks
   * The identifier comes from a validated session membership.
   *
   */
  readonly onSwitchWorkspace: (workspaceId: string) => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <>
      <span className="popover-label" id="workspace-popover-title">
        {t("common:workspace.spaces")}
      </span>
      {(session?.workspaces ?? []).map((workspace) => {
        const isSelected = workspace.id === session?.activeWorkspace.id;
        const switchProps = createWorkspaceSwitchProps({
          isSelected,
          workspaceId: workspace.id,
          onSwitchWorkspace,
          onClose,
        });
        return (
          <WorkspaceOption
            description={workspace.organizationName}
            initials={workspace.initials}
            isSelected={isSelected}
            key={workspace.id}
            name={workspace.name}
            {...switchProps}
          />
        );
      })}
      <Button
        className="popover-footer"
        disabled
        size="sm"
        type="button"
        variant="ghost"
      >
        <Icon name="plus" size={14} /> {t("common:workspace.create")}
      </Button>
    </>
  );
}

/**
 * Renders the selected trigger-anchored menu.
 *
 * @remarks
 * Every menu is validated against the shared activating-element invariant.
 *
 * @param overlay - Selected menu popover.
 *
 * @param props - Trigger and application callbacks for the menu.
 *
 * @returns The selected anchored popover.
 *
 */
export function renderMenuPopover(
  overlay: "notifications" | "workspace" | "profile",
  props: AppMenuPopoverProps,
) {
  const anchorElement = requirePopoverAnchorElement(props.anchorElement);

  switch (overlay) {
    case "notifications":
      return <NotificationPopover {...props} anchorElement={anchorElement} />;
    case "workspace":
      return <WorkspacePopover {...props} anchorElement={anchorElement} />;
    case "profile":
      return (
        <ProfilePopover
          anchorElement={anchorElement}
          onClose={props.onClose}
          onExitComplete={props.onExitComplete}
          isOpen={props.isOpen}
          isSessionError={props.isSessionError}
          onRetrySession={props.onRetrySession}
          session={props.session}
          updateLanguage={props.updateLanguage}
        />
      );
  }
}
