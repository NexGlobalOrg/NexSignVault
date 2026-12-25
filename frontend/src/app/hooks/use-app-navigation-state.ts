import { useState } from "react";

import { AppSections, type Overlay, type Section } from "@/app/navigation.js";
import type { Envelope } from "@/modules/envelopes/presentation/index.js";

/**
 * Owns navigation, selected-envelope, and overlay state.
 *
 * @remarks
 * The application state coordinates section changes with server-list filters.
 *
 * @returns Navigation values and actions for the application shell.
 *
 */
export function useAppNavigationState() {
  const [section, setSection] = useState<Section>(AppSections.Overview);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [selectedEnvelope, setSelectedEnvelope] = useState<Envelope | null>(
    null,
  );
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  /**
   * Navigates to a section and closes the sidebar.
   *
   * @remarks
   * List-filter resets are coordinated by the application state.
   *
   * @param nextSection - Destination selected by the user.
   *
   * @returns Navigation and sidebar state are updated.
   *
   */
  function changeSection(nextSection: Section): void {
    setSection(nextSection);
    setSidebarOpen(false);
  }

  /**
   * Selects an envelope and opens its detail overlay.
   *
   * @remarks
   * The selected view model remains available while the detail overlay is open.
   *
   * @param envelope - Envelope to show in the detail view.
   *
   * @returns The selected envelope and detail overlay are updated.
   *
   */
  function openEnvelope(envelope: Envelope): void {
    setSelectedEnvelope(envelope);
    setOverlay("detail");
  }

  /**
   * Toggles an overlay without changing other app state.
   *
   * @remarks
   * Selecting the currently open overlay closes it.
   *
   * @param nextOverlay - Overlay identifier to toggle.
   *
   * @returns The requested overlay state is selected.
   *
   */
  function toggleOverlay(nextOverlay: Exclude<Overlay, null>): void {
    setOverlay((current) => {
      const isTargetOverlayOpen = current === nextOverlay;

      if (isTargetOverlayOpen) {
        return null;
      }

      return nextOverlay;
    });
  }

  return {
    changeSection,
    isSidebarOpen,
    openEnvelope,
    overlay,
    section,
    selectedEnvelope,
    setOverlay,
    setSidebarOpen,
    toggleOverlay,
  };
}
