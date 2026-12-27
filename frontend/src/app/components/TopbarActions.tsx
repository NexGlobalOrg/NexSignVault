import {
  Button,
  Icon,
  IconButton,
  type CommandSearchTriggerProps,
} from "@nex-ui/react";

import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import { appSectionTranslationKeys } from "@/app/navigation-translation-keys.js";
import { AppSections, type Overlay, type Section } from "@/app/navigation.js";
import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type {
  NexSignVaultTranslate,
  NexSignVaultTranslationKey,
} from "@/i18n/use-nexsignvault-translation.js";
import type { GlobalSearchPort } from "@/modules/global-search/application/index.js";
import { GlobalSearch } from "@/modules/global-search/presentation/index.js";
import type { GlobalSearchPage } from "@/modules/global-search/presentation/index.js";

import type { ReactNode } from "react";

/**
 * Stable ids for the top-bar popover controls.
 *
 * @remarks
 * Sidebar and top-bar triggers reference the matching mounted dialogs.
 *
 */
export const popoverElementIds = {
  notifications: "notifications-popover",
  profile: "profile-popover",
  workspace: "workspace-popover",
};

/**
 * Translated labels used when indexing application pages in global search.
 *
 * @remarks
 * These descriptions keep the local page catalog translated with app content.
 *
 */
const searchablePageDescriptions: Record<Section, NexSignVaultTranslationKey> =
  {
    [AppSections.Contacts]: "search:pages.contacts",
    [AppSections.Documents]: "search:pages.documents",
    [AppSections.Envelopes]: "search:pages.envelopes",
    [AppSections.Overview]: "search:pages.overview",
    [AppSections.Settings]: "search:pages.settings",
    [AppSections.Templates]: "search:pages.templates",
  };
/**
 * Navigable application sections exposed by local page search.
 *
 * @remarks
 * Only real navigable sections may be indexed by local page search.
 *
 */
const searchableSections: readonly Section[] = [
  AppSections.Overview,
  AppSections.Envelopes,
  AppSections.Documents,
  AppSections.Templates,
  AppSections.Contacts,
  AppSections.Settings,
];

/**
 * Describes top-bar action state and callbacks.
 *
 * @remarks
 * The global-search feature opens pages or persisted envelope details only
 * after explicit result selection.
 *
 */
interface TopbarActionsProps {
  /**
   * Session values used by the profile action.
   *
   * @remarks
   * The shell supplies this display model from its session query.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Selected application overlay.
   *
   * @remarks
   * Controls the active state of notification and profile triggers.
   *
   */
  readonly overlay: Overlay;
  /**
   * Callback requesting application navigation.
   *
   * @remarks
   * Global search invokes it only for explicitly selected page results.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Opens a persisted envelope result in the current page's detail overlay.
   *
   * @remarks
   * The callback runs only after explicit result selection.
   *
   */
  readonly onOpenEnvelope: (envelope: EnvelopeListItem) => void;
  /**
   * Workspace-aware global-search application port.
   *
   * @remarks
   * The feature calls this only for an open, settled query.
   *
   */
  readonly searchGlobal: GlobalSearchPort["search"];
  /**
   * Workspace scope used in the global-search cache key.
   *
   * @remarks
   * Search results from other workspaces cannot share this key.
   *
   */
  readonly workspaceId: string;
  /**
   * Callback toggling an overlay.
   *
   * @remarks
   * Notification and profile controls pass their identifiers and buttons.
   *
   */
  readonly onToggleOverlay: (
    overlay: Exclude<Overlay, null>,
    anchorElement: HTMLElement,
  ) => void;
}

/**
 * Builds the localized, shell-owned page catalog for global search.
 *
 * @remarks
 * Each destination is a real application section.
 *
 * @param t - Active localized copy resolver.
 *
 * @returns Searchable pages with localized titles and descriptions.
 *
 */
function getSearchablePages(
  t: NexSignVaultTranslate,
): readonly GlobalSearchPage<Section>[] {
  return searchableSections.map((section) => ({
    id: section,
    title: t(appSectionTranslationKeys[section]),
    description: t(searchablePageDescriptions[section]),
    value: section,
  }));
}

/**
 * Renders the app-owned button used as the anchored search trigger.
 *
 * @remarks
 * Nex UI supplies the native button and popover accessibility attributes.
 *
 * @param triggerProps - Anchor and accessibility properties from Nex UI.
 *
 * @param t - Active localized copy resolver.
 *
 * @returns The translated top-bar search button.
 *
 */
function renderSearchTrigger(
  triggerProps: CommandSearchTriggerProps,
  t: NexSignVaultTranslate,
): ReactNode {
  return (
    <Button
      {...triggerProps}
      aria-keyshortcuts="Control+K Meta+K"
      aria-label={t("common:app.searchDocuments")}
      className="top-search"
      contentLayout="custom"
      variant="ghost"
    >
      <Icon aria-hidden="true" name="search" size={15} />
      <span>{t("common:app.searchShortcut")}</span>
      <kbd>
        <Icon aria-hidden="true" name="command" size={10} /> K
      </kbd>
    </Button>
  );
}

/**
 * Renders the notification action with its anchored overlay callback.
 *
 * @remarks
 * The expanded state identifies whether notifications currently own the overlay.
 *
 * @param isOpen - Whether the notification dialog is open.
 *
 * @param onToggleOverlay - Callback opening or closing the notifications view.
 *
 * @param t - Active localized copy resolver.
 *
 * @returns The accessible notification button.
 *
 */
function renderNotificationAction(
  isOpen: boolean,
  onToggleOverlay: TopbarActionsProps["onToggleOverlay"],
  t: NexSignVaultTranslate,
): ReactNode {
  return (
    <IconButton
      label={t("notifications:open")}
      aria-controls={isOpen ? popoverElementIds.notifications : undefined}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className="notification-button"
      icon="bell"
      onClick={(event) => {
        onToggleOverlay("notifications", event.currentTarget);
      }}
    />
  );
}

/**
 * State and dependencies used to render the profile action.
 *
 * @remarks
 * These props keep the action independent from session fetching and shell state.
 *
 */
interface ProfileActionProps {
  /**
   * Whether the profile dialog is open.
   *
   * @remarks
   * The button reflects the overlay's expanded state.
   *
   */
  readonly isOpen: boolean;
  /**
   * Callback toggling the profile dialog.
   *
   * @remarks
   * The button supplies its element as the overlay anchor.
   *
   */
  readonly onToggleOverlay: TopbarActionsProps["onToggleOverlay"];
  /**
   * Active localized copy resolver.
   *
   * @remarks
   * The profile action resolves its accessible label with this function.
   *
   */
  readonly translate: NexSignVaultTranslate;
  /**
   * Session values used by the profile action.
   *
   * @remarks
   * The action displays the current user's initials when available.
   *
   */
  readonly session: SessionViewModel | undefined;
}

/**
 * Renders the profile action with its anchored overlay callback.
 *
 * @remarks
 * The button exposes profile overlay state to assistive technology.
 *
 * @param props - Profile action state and callback.
 *
 * @param props.isOpen - Whether the profile dialog is open.
 *
 * @param props.onToggleOverlay - Callback toggling the profile dialog.
 *
 * @param props.translate - Active localized copy resolver.
 *
 * @param props.session - Session values used by the profile action.
 *
 * @returns The accessible profile button.
 *
 */
function renderProfileAction({
  isOpen,
  onToggleOverlay,
  translate,
  session,
}: ProfileActionProps): ReactNode {
  return (
    <Button
      aria-label={translate("common:app.openProfile")}
      aria-controls={isOpen ? popoverElementIds.profile : undefined}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className="top-avatar"
      contentLayout="custom"
      onClick={(event) => {
        onToggleOverlay("profile", event.currentTarget);
      }}
      size="icon"
      variant="ghost"
    >
      {session?.user.initials ?? "—"}
    </Button>
  );
}

/**
 * Renders the top-bar action contents with pre-resolved application copy.
 *
 * @remarks
 * Search opens only real pages and persisted envelopes scoped to the workspace.
 *
 * @param props - Top-bar overlay and application callbacks.
 *
 * @param t - Active localized copy resolver.
 *
 * @returns Search, notification, and profile controls.
 *
 */
function renderTopbarActionContents(
  props: TopbarActionsProps,
  t: NexSignVaultTranslate,
): ReactNode {
  const {
    overlay,
    onNavigate,
    onOpenEnvelope,
    onToggleOverlay,
    searchGlobal,
    session,
    workspaceId,
  } = props;
  const isNotificationsOpen = overlay === "notifications";
  const isProfileOpen = overlay === "profile";
  const pages = getSearchablePages(t);

  return (
    <div className="topbar-actions">
      <GlobalSearch
        keyboardShortcutsEnabled={overlay === null}
        onNavigatePage={onNavigate}
        onOpenEnvelope={onOpenEnvelope}
        pages={pages}
        renderTrigger={(triggerProps) => renderSearchTrigger(triggerProps, t)}
        search={searchGlobal}
        workspaceId={workspaceId}
      />
      {renderNotificationAction(isNotificationsOpen, onToggleOverlay, t)}
      {renderProfileAction({
        isOpen: isProfileOpen,
        onToggleOverlay,
        session,
        translate: t,
      })}
    </div>
  );
}

/**
 * Renders top-bar search, notification, and profile actions.
 *
 * @remarks
 * Search opens an anchored command surface and supports Ctrl/Meta+K.
 *
 * @param props - Top-bar action state and callbacks.
 *
 * @param props.overlay - Selected application overlay.
 *
 * @param props.onNavigate - Callback for explicitly selected app pages.
 *
 * @param props.onOpenEnvelope - Callback for selected persisted envelopes.
 *
 * @param props.onToggleOverlay - Callback toggling a chrome overlay.
 *
 * @param props.searchGlobal - Workspace-scoped envelope-search port.
 *
 * @param props.workspaceId - Current workspace cache scope.
 *
 * @returns The rendered top-bar actions.
 *
 */
export function TopbarActions(props: TopbarActionsProps) {
  const { t } = useNexSignVaultTranslation();

  return renderTopbarActionContents(props, t);
}
