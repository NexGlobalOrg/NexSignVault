import { AppSidebar } from "@/app/components/AppChrome.js";
import { AppOverlayLayers } from "@/app/components/AppOverlayLayers.js";
import { appDependencies } from "@/app/composition/app-dependencies.js";
import type { AppState } from "@/App.js";

/**
 * Props shared by application shell region components.
 *
 * @remarks
 * Regions receive state and callbacks without owning business logic.
 *
 */
interface AppShellRegionProps {
  /**
   * Active application shell state.
   *
   * @remarks
   * Regions forward state without mutating business queries.
   *
   */
  readonly state: AppState;
}

/**
 * Renders the application sidebar from shell state.
 *
 * @remarks
 * It forwards navigation, overlay and session callbacks.
 *
 * @param props - Application state and overlay toggle callback.
 *
 * @param props.state - Active application shell state.
 *
 * @param props.toggleOverlay - Callback toggling anchored overlays.
 *
 * @returns The application sidebar.
 *
 */
export function AppSidebarRegion({
  state,
  toggleOverlay,
}: AppShellRegionProps & {
  /**
   * Callback toggling an anchored application overlay.
   *
   * @remarks
   * The activation element remains available for popover positioning.
   *
   */
  readonly toggleOverlay: (
    overlay: Exclude<AppState["overlay"], null>,
    anchorElement: HTMLElement,
  ) => void;
}) {
  return (
    <AppSidebar
      isSidebarOpen={state.isSidebarOpen}
      isSessionError={state.isSessionError}
      onCloseSidebar={() => {
        state.setSidebarOpen(false);
      }}
      onNavigate={state.changeSection}
      onToast={state.showToast}
      onToggleOverlay={toggleOverlay}
      overlay={state.overlay}
      pendingCount={state.pendingCount}
      section={state.section}
      session={state.session}
    />
  );
}

/**
 * Renders application overlays from shell state.
 *
 * @remarks
 * It centralizes the overlay prop bundle used by AppLayout.
 *
 * @param props - Application state and overlay callbacks.
 *
 * @param props.state - Active application shell state.
 *
 * @param props.anchorElement - Trigger element or null for modal overlays.
 *
 * @param props.closeOverlay - Callback closing the active overlay.
 *
 * @returns Configured application overlays.
 *
 */
export function AppOverlayRegion({
  state,
  anchorElement,
  closeOverlay,
}: AppShellRegionProps & {
  /**
   * Trigger element for an anchored popover.
   *
   * @remarks
   * Modal overlays leave this value null.
   *
   */
  readonly anchorElement: HTMLElement | null;
  /**
   * Callback closing the active overlay.
   *
   * @remarks
   * It is shared by modal and popover dismissal behavior.
   *
   */
  readonly closeOverlay: () => void;
}) {
  return (
    <AppOverlayLayers
      anchorElement={anchorElement}
      listContacts={appDependencies.listContacts}
      onClose={closeOverlay}
      onCreate={state.createEnvelope}
      onDismissToast={state.clearToast}
      onNavigate={state.changeSection}
      onToast={state.showToast}
      overlay={state.overlay}
      selectedEnvelope={state.selectedEnvelope}
      session={state.session}
      isSessionError={state.isSessionError}
      onRetrySession={state.retrySessionQuery}
      onSwitchWorkspace={state.switchWorkspace}
      updateLanguage={state.updateLanguage}
      toast={state.toast}
      workspaceId={state.workspaceId}
    />
  );
}
