import { Button } from "@nex-ui/react";
import { useRef } from "react";

import {
  SidebarContents,
  type SidebarPartsProps,
} from "@/app/components/AppSidebarParts.js";
import { AppTopbar } from "@/app/components/AppTopbar.js";
import { sidebarElementId } from "@/app/components/chrome-element-ids.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { useDialogFocus } from "@/shared/hooks/use-dialog-focus.js";

/**
 * Renders the mobile sidebar backdrop as a labeled close control.
 *
 * @remarks
 * The control is displayed only while the responsive drawer is open.
 *
 * @param props - Backdrop label and close callback.
 *
 * @param props.label - Localized accessible close label.
 *
 * @param props.onClose - Callback requesting drawer closure.
 *
 * @returns The backdrop button.
 *
 */
function MobileSidebarBackdrop({
  label,
  onClose,
}: {
  /**
   * Localized accessible label for closing the drawer.
   *
   * @remarks
   * The button has no visible text and is announced by this label.
   *
   */
  readonly label: string;
  /**
   * Callback requesting drawer closure.
   *
   * @remarks
   * The backdrop invokes the callback when activated.
   *
   */
  readonly onClose: () => void;
}) {
  return (
    <Button
      aria-label={label}
      className="mobile-backdrop"
      onClick={onClose}
      size="icon"
      variant="ghost"
    />
  );
}

/**
 * Renders the application sidebar.
 *
 * @remarks
 * The mobile drawer contains focus, closes with Escape, and restores focus.
 *
 * @param props - Sidebar state and callbacks.
 *
 * @param props.overlay - Selected overlay.
 *
 * @param props.pendingCount - Pending envelope count.
 *
 * @param props.section - Active section.
 *
 * @param props.session - Session data presented in sidebar controls.
 *
 * @param props.isSessionError - Whether session loading failed.
 *
 * @param props.isSidebarOpen - Whether the sidebar is open.
 *
 * @param props.onCloseSidebar - Sidebar close callback.
 *
 * @param props.onNavigate - Section navigation callback.
 *
 * @param props.onToast - Callback displaying a toast.
 *
 * @param props.onToggleOverlay - Overlay toggle callback.
 *
 * @returns The rendered sidebar.
 *
 */
export function AppSidebar({
  overlay,
  pendingCount,
  section,
  session,
  isSessionError,
  isSidebarOpen,
  onCloseSidebar,
  onNavigate,
  onToast,
  onToggleOverlay,
}: SidebarPartsProps & {
  /**
   * Whether the sidebar is open.
   *
   * @remarks
   * The mobile drawer state controls backdrop and dialog semantics.
   *
   */
  readonly isSidebarOpen: boolean;
}) {
  const { t } = useNexSignVaultTranslation();
  const isSidebarModalOpen = isSidebarOpen && overlay === null;
  const sidebarRef = useRef<HTMLElement>(null);
  useDialogFocus(sidebarRef, onCloseSidebar, isSidebarModalOpen);

  return (
    <>
      {isSidebarOpen && (
        <MobileSidebarBackdrop
          label={t("common:app.closeMenu")}
          onClose={onCloseSidebar}
        />
      )}
      <aside
        aria-label={t("navigation:primaryNav")}
        aria-modal={isSidebarModalOpen || undefined}
        className={`sidebar ${isSidebarOpen ? "sidebar-open" : ""}`}
        id={sidebarElementId}
        ref={sidebarRef}
        role={isSidebarModalOpen ? "dialog" : "complementary"}
        tabIndex={isSidebarModalOpen ? -1 : undefined}
      >
        <SidebarContents
          onCloseSidebar={onCloseSidebar}
          onNavigate={onNavigate}
          onToast={onToast}
          onToggleOverlay={onToggleOverlay}
          overlay={overlay}
          pendingCount={pendingCount}
          session={session}
          isSessionError={isSessionError}
          section={section}
        />
      </aside>
    </>
  );
}

export { AppTopbar };
