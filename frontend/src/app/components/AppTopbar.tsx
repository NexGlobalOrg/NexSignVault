import { Icon, IconButton } from "@nex-ui/react";

import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import { sidebarElementId } from "@/app/components/chrome-element-ids.js";
import { TopbarActions } from "@/app/components/TopbarActions.js";
import { appSectionTranslationKeys } from "@/app/navigation-translation-keys.js";
import type { Overlay, Section } from "@/app/navigation.js";
import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { GlobalSearchPort } from "@/modules/global-search/application/index.js";

/**
 * Describes top-bar state and callbacks.
 *
 * @remarks
 * Top-bar controls delegate navigation and overlay changes to the shell.
 *
 */
interface AppTopbarProps {
  /**
   * Current session identity and workspace labels.
   *
   * @remarks
   * The shell supplies values validated from the session HTTP response.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Selected application overlay.
   *
   * @remarks
   * The top-bar actions reflect the selected overlay in their state.
   *
   */
  readonly overlay: Overlay;
  /**
   * Active application section.
   *
   * @remarks
   * Breadcrumbs use this value for the current page label.
   *
   */
  readonly section: Section;
  /**
   * Callback toggling a chrome overlay.
   *
   * @remarks
   * Action triggers provide their element for popover positioning.
   *
   */
  readonly onToggleOverlay: (
    overlay: Exclude<Overlay, null>,
    anchorElement: HTMLElement,
  ) => void;
  /**
   * Callback requesting the mobile sidebar to open.
   *
   * @remarks
   * The menu button invokes this callback.
   *
   */
  readonly onOpenMenu: () => void;
  /**
   * Whether the responsive sidebar drawer is open.
   *
   * @remarks
   * The menu button exposes this state to assistive technology.
   *
   */
  readonly isSidebarOpen: boolean;
  /**
   * Callback requesting application navigation.
   *
   * @remarks
   * Global search invokes this after selecting a page destination.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Callback opening selected envelope details.
   *
   * @remarks
   * Global search invokes this after selecting a persisted envelope result.
   *
   */
  readonly onOpenEnvelope: (envelope: EnvelopeListItem) => void;
  /**
   * Current workspace cache scope.
   *
   * @remarks
   * The global-search cache key includes this identifier.
   *
   */
  readonly workspaceId: string;
  /**
   * Port for workspace-scoped global search.
   *
   * @remarks
   * The global-search feature uses this port only for settled queries.
   *
   */
  readonly searchGlobal: GlobalSearchPort["search"];
}

/**
 * Renders application breadcrumbs and top-bar actions.
 *
 * @remarks
 * The menu control requests opening the sidebar.
 *
 * @param props - Top-bar state and callbacks.
 *
 * @param props.overlay - Selected application overlay.
 *
 * @param props.section - Active application section.
 *
 * @param props.onToggleOverlay - Callback toggling a chrome overlay.
 *
 * @param props.onOpenMenu - Callback opening the mobile sidebar.
 *
 * @param props.isSidebarOpen - Whether the responsive sidebar is open.
 *
 * @param props.onNavigate - Callback navigating to a selected section.
 *
 * @param props.onOpenEnvelope - Callback opening selected envelope details.
 *
 * @param props.workspaceId - Current workspace cache scope.
 *
 * @param props.session - Validated session presentation values.
 *
 * @param props.searchGlobal - Port for workspace-scoped global search.
 *
 * @returns The rendered application top bar.
 *
 */
export function AppTopbar({
  overlay,
  section,
  onToggleOverlay,
  onOpenMenu,
  isSidebarOpen,
  onNavigate,
  onOpenEnvelope,
  workspaceId,
  session,
  searchGlobal,
}: AppTopbarProps) {
  const { t } = useNexSignVaultTranslation();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <IconButton
          label={t("common:app.openMenu")}
          aria-controls={sidebarElementId}
          aria-expanded={isSidebarOpen}
          aria-haspopup="dialog"
          className="mobile-menu-button"
          icon="menu"
          onClick={onOpenMenu}
        />
        <div className="breadcrumbs">
          <span className="workspace-breadcrumb">
            {session?.activeWorkspace.name ?? t("common:workspace.loading")}
          </span>
          <Icon aria-hidden="true" name="chevron-right" size={14} />
          <strong className="current-breadcrumb">
            {t(appSectionTranslationKeys[section])}
          </strong>
        </div>
      </div>
      <TopbarActions
        onNavigate={onNavigate}
        onOpenEnvelope={onOpenEnvelope}
        onToggleOverlay={onToggleOverlay}
        overlay={overlay}
        searchGlobal={searchGlobal}
        session={session}
        workspaceId={workspaceId}
      />
    </header>
  );
}
