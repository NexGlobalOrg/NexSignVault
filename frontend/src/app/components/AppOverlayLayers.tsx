import { Icon, IconButton, LoadingState, MotionPresence } from "@nex-ui/react";
import {
  Suspense,
  createElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { renderMenuPopover } from "@/app/components/AppMenuPopovers.js";
import type { Overlay, Section } from "@/app/navigation.js";
import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/index.js";
import type {
  EnvelopeCreateCommand,
  EnvelopeCreationResult,
} from "@/modules/envelopes/application/index.js";
import {
  EnvelopeDetailModal,
  lazyCreateEnvelopeModal,
  type Envelope,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Renders accessible pending feedback while the create-modal chunk loads.
 *
 * @remarks
 * The fallback preserves the modal backdrop/surface geometry so loading does
 * not flash empty content and assistive technology receives a status label.
 *
 * @returns A dialog-like loading surface.
 *
 */
function OverlayChunkFallback() {
  const { t } = useNexSignVaultTranslation();
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <LoadingState label={t("common:app.loadingPage")} />
      </div>
    </div>
  );
}

/**
 * Describes overlay state and application callbacks.
 *
 * @remarks
 * The layer component renders the selected overlay and any toast.
 *
 */
interface AppOverlayLayersProps {
  /**
   * Current-session data consumed by chrome menus.
   *
   * @remarks
   * The API adapter validates the response before it reaches this layer.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Whether the current-session request failed.
   *
   * @remarks
   * Profile menu displays a localized recovery action for this state.
   *
   */
  readonly isSessionError: boolean;
  /**
   * Whether a session request is actively fetching.
   *
   * @remarks
   * Retry actions show loading state until the request settles.
   *
   */
  readonly isSessionFetching: boolean;
  /**
   * Retries the current-session request.
   *
   * @remarks
   * The profile menu invokes this callback after an error.
   *
   */
  readonly onRetrySession: () => void;
  /**
   * Stable identifier for the active workspace.
   *
   * @remarks
   * Envelope creation uses the same workspace scope as the other adapters.
   *
   */
  readonly workspaceId: string;
  /**
   * Workspace contact collection capability.
   *
   * @remarks Envelope creation uses it to select a known recipient.
   *
   */
  readonly listContacts: ContactPort["list"];
  /**
   * Element that activated the selected anchored popover.
   *
   * @remarks
   * Modal overlays do not use this value.
   *
   */
  readonly anchorElement: HTMLElement | null;
  /**
   * Selected overlay.
   *
   * @remarks
   * A null value selects no overlay.
   *
   */
  readonly overlay: Overlay;
  /**
   * Envelope selected for details.
   *
   * @remarks
   * The detail overlay requires this value.
   *
   */
  readonly selectedEnvelope: Envelope | null;
  /**
   * Current toast message.
   *
   * @remarks
   * An empty string hides the toast.
   *
   */
  readonly toast: string;
  /**
   * Callback requesting overlay closure.
   *
   * @remarks
   * Modals and popovers invoke this callback.
   *
   */
  readonly onClose: () => void;
  /**
   * Callback requesting toast dismissal.
   *
   * @remarks
   * The toast close button invokes this callback.
   *
   */
  readonly onDismissToast: () => void;
  /**
   * Callback submitting an envelope creation command.
   *
   * @remarks
   * The create modal uses its result.
   *
   */
  readonly onCreate: (
    request: EnvelopeCreateCommand,
  ) => Promise<EnvelopeCreationResult>;
  /**
   * Callback requesting navigation.
   *
   * @remarks
   * The notifications popover uses this callback.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Switches the active workspace scope.
   *
   * @remarks
   * Workspace menu options invoke this callback with a validated membership.
   *
   */
  readonly onSwitchWorkspace: (workspaceId: string) => void;
}

/**
 * Renders a dismissible status message.
 *
 * @remarks
 * The status role announces the message to assistive technology.
 *
 * @param props - Toast text and dismissal callback.
 *
 * @param props.message - Message announced in the status region.
 *
 * @param props.onClose - Callback dismissing the toast.
 *
 * @returns The rendered status message.
 *
 */
function ToastMessage({
  message,
  onClose,
}: {
  /**
   * Message displayed in the toast.
   *
   * @remarks
   * The text is rendered inside the status region.
   *
   */
  readonly message: string;
  /**
   * Callback dismissing the toast.
   *
   * @remarks
   * The close button invokes this callback.
   *
   */
  readonly onClose: () => void;
}) {
  const { t } = useNexSignVaultTranslation();
  const [isVisible, setIsVisible] = useState(message.length > 0);

  useEffect(() => {
    setIsVisible(message.length > 0);
  }, [message]);

  /**
   * Starts the visual exit for the toast message.
   *
   * @remarks
   * The toast remains mounted until its transition completes.
   *
   * @returns The toast remains mounted until its transition completes.
   *
   */
  function requestClose(): void {
    setIsVisible(false);
  }

  const shouldShowToast = message.length > 0 && isVisible;

  return (
    <MotionPresence
      onExitComplete={onClose}
      preset="fade-up"
      visible={shouldShowToast}
    >
      <div className="toast" role="status">
        <Icon name="check-check" size={17} />
        <span>{message}</span>
        <IconButton
          label={t("common:toast.close")}
          icon="x"
          onClick={requestClose}
          size="sm"
        />
      </div>
    </MotionPresence>
  );
}

/**
 * Renders the selected modal overlay.
 *
 * @remarks
 * The detail overlay is rendered only while its envelope is selected.
 *
 * @param props - Overlay state and application callbacks.
 *
 * @param props.overlay - Identifier for the active application overlay, or null when none is open.
 *
 * @param props.anchorElement - Trigger element for the active popover.
 *
 * @param props.selectedEnvelope - Envelope for the detail overlay.
 *
 * @param props.onClose - Overlay close callback.
 *
 * @param props.onCreate - Envelope creation callback.
 *
 * @param props.onNavigate - Navigation callback.
 *
 * @returns The selected overlay or null.
 *
 */
function renderSelectedOverlay(props: AppOverlayLayersProps) {
  const isNewOverlay = props.overlay === "new";

  if (isNewOverlay) {
    return (
      <Suspense fallback={<OverlayChunkFallback />}>
        {createElement(lazyCreateEnvelopeModal, {
          listContacts: props.listContacts,
          onClose: props.onClose,
          onCreate: props.onCreate,
          workspaceId: props.workspaceId,
        })}
      </Suspense>
    );
  }

  const isDetailOverlay = props.overlay === "detail";
  const hasSelectedEnvelope = props.selectedEnvelope !== null;
  const shouldShowDetail = isDetailOverlay && hasSelectedEnvelope;

  if (!shouldShowDetail) {
    return null;
  }

  return (
    <EnvelopeDetailModal
      envelope={props.selectedEnvelope}
      onClose={props.onClose}
    />
  );
}

/**
 * Overlay variants rendered as trigger-anchored menus.
 *
 * @remarks
 * These surfaces use controlled presence instead of modal lifecycle state.
 *
 */
type MenuOverlay = "notifications" | "profile" | "workspace";

/**
 * Determines whether an overlay is one of the trigger-anchored menus.
 *
 * @remarks
 * The application shell animates menu exits without changing modal behavior.
 *
 * @param overlay - Currently selected application overlay.
 *
 * @returns Whether the overlay renders an anchored menu.
 *
 */
function isMenuOverlay(overlay: Overlay): overlay is MenuOverlay {
  return (
    overlay === "notifications" ||
    overlay === "profile" ||
    overlay === "workspace"
  );
}

/**
 * Manages controlled exit state for application menu overlays.
 *
 * @remarks
 * A snapshot preserves trigger props when the application closes a menu
 * externally, such as when its trigger is toggled.
 *
 * @param props - Current overlay state and application callbacks.
 *
 * @returns Menu props, visibility, and exit callbacks for the shell.
 *
 */
function useMenuExitState(props: AppOverlayLayersProps) {
  const [closingOverlay, setClosingOverlay] = useState<Overlay>(null);
  const [externallyClosingMenu, setExternallyClosingMenu] =
    useState<AppOverlayLayersProps | null>(null);
  const previousPropsRef = useRef(props);
  const activeProps = externallyClosingMenu ?? props;
  const selectedOverlay = activeProps.overlay;
  const isSelectedMenu = isMenuOverlay(selectedOverlay);
  const isExternalClose = externallyClosingMenu !== null;
  const isClosing =
    isSelectedMenu && (isExternalClose || closingOverlay === selectedOverlay);

  useEffect(() => {
    setClosingOverlay(null);
  }, [props.overlay]);

  useLayoutEffect(() => {
    const previousProps = previousPropsRef.current;
    const wasMenuOpen = isMenuOverlay(previousProps.overlay);

    const hasExternallyClosedMenu = wasMenuOpen && props.overlay === null;
    const hasSelectedOverlay = props.overlay !== null;

    if (hasExternallyClosedMenu) {
      setExternallyClosingMenu(previousProps);
    } else if (hasSelectedOverlay) {
      setExternallyClosingMenu(null);
    }

    previousPropsRef.current = props;
  }, [props]);

  /**
   * Starts the selected menu's exit transition.
   *
   * @remarks
   * Visibility changes without dropping the anchored overlay layer.
   *
   * @returns The selected menu becomes hidden but remains mounted.
   *
   */
  function requestClose(): void {
    if (isSelectedMenu) {
      setClosingOverlay(selectedOverlay);
    }
  }

  /**
   * Removes the menu after its exit transition finishes.
   *
   * @remarks
   * External state changes already closed the application overlay.
   *
   * @returns The application overlay closes when it was not already
   * closed externally.
   *
   */
  function completeExit(): void {
    if (isExternalClose) {
      setExternallyClosingMenu(null);
    } else if (isClosing) {
      props.onClose();
    }
  }

  return {
    activeProps,
    isClosing,
    onClose: requestClose,
    onExitComplete: completeExit,
  };
}

/**
 * Renders the active overlay and any toast.
 *
 * @remarks
 * Trigger-positioned menus and modal layers remain independently controlled.
 *
 * @param props - Overlay state and application callbacks.
 *
 * @returns The rendered overlay elements.
 *
 */
export function AppOverlayLayers(props: AppOverlayLayersProps) {
  const menuExit = useMenuExitState(props);
  const selectedOverlay = menuExit.activeProps.overlay;
  const isSelectedMenu = isMenuOverlay(selectedOverlay);
  const selectedContent = isSelectedMenu
    ? renderMenuPopover(selectedOverlay, {
        ...menuExit.activeProps,
        session: props.session,
        isSessionError: props.isSessionError,
        isSessionFetching: props.isSessionFetching,
        onRetrySession: props.onRetrySession,
        onSwitchWorkspace: props.onSwitchWorkspace,
        isOpen: !menuExit.isClosing,
        onClose: menuExit.onClose,
        onExitComplete: menuExit.onExitComplete,
      })
    : renderSelectedOverlay(menuExit.activeProps);

  return (
    <>
      {selectedContent}
      <ToastMessage message={props.toast} onClose={props.onDismissToast} />
    </>
  );
}
