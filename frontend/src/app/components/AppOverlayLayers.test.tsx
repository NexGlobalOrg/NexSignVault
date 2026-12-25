import { Button } from "@nex-ui/react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppOverlayLayers } from "@/app/components/AppOverlayLayers.js";
import type { Overlay } from "@/app/navigation.js";
import {
  EnvelopeDisplayStatuses as envelopeDisplayStatuses,
  type Envelope,
} from "@/modules/envelopes/presentation/index.js";

import type * as nexUi from "@nex-ui/react";
import type { ReactNode } from "react";

/**
 * Overlay fixture identifier used by the shell lifecycle tests.
 *
 * @remarks
 * The test selects the profile-menu branch.
 *
 */
const profileOverlayName = "profile";
/**
 * Accessible label for requesting menu closure.
 *
 * @remarks
 * The mocked menu uses this button to begin its exit.
 *
 */
const dismissMenuButtonLabel = "Dismiss menu";
/**
 * Accessible label for completing a mocked menu exit.
 *
 * @remarks
 * Tests invoke this only after checking the shell's visibility state.
 *
 */
const completeMenuExitButtonLabel = "Complete menu exit";
/**
 * Accessible label identifying the mocked create-modal close action.
 *
 * @remarks
 * The application shell owns the callback that closes the selected modal.
 *
 */
const closeCreateModalButtonLabel = "Close create modal";
/**
 * Test identifier for the selected-envelope detail modal.
 *
 * @remarks
 * The detail surface is rendered only when an envelope is selected.
 *
 */
const detailModalTestId = "envelope-detail-modal";
/**
 * Test identifier for the new-envelope creation modal.
 *
 * @remarks
 * The new-overlay branch renders this surface independently of envelope state.
 *
 */
const createModalTestId = "create-envelope-modal";
/**
 * Accessible label identifying completion of the mocked toast exit.
 *
 * @remarks
 * Toast dismissal is finalized only after its presence transition completes.
 *
 */
const completeToastExitButtonLabel = "Complete toast exit";
/**
 * Localized message shown by the toast lifecycle case.
 *
 * @remarks
 * The shell dismisses the message after its exit animation finishes.
 *
 */
const toastMessage = "Envelope created successfully.";
/**
 * Persisted envelope passed to the detail overlay.
 *
 * @remarks
 * The fixture represents the presentation model consumed by the modal.
 *
 */
const selectedEnvelope: Envelope = {
  id: "NX-2025-084",
  title: "Services agreement",
  recipient: "Mariana Costa",
  initials: "MC",
  status: envelopeDisplayStatuses.AwaitingSignature,
  updatedAt: "Jan 8, 2025",
};

/**
 * Minimal callbacks required by the mocked menu renderer.
 *
 * @remarks
 * The test surface exposes controlled visibility and exit completion.
 *
 */
interface MockMenuPopoverProps {
  /**
   * Whether the menu should remain visible.
   *
   * @remarks
   * The shell changes this before unmounting the menu.
   *
   */
  readonly isOpen: boolean;
  /**
   * Requests a menu exit.
   *
   * @remarks
   * The shell begins the controlled transition.
   *
   */
  readonly onClose: () => void;
  /**
   * Completes the menu exit.
   *
   * @remarks
   * The shell removes the menu after this callback.
   *
   */
  readonly onExitComplete: () => void;
}

/**
 * Props consumed by the isolated create-modal surface.
 *
 * @remarks
 * The test only needs to exercise the shell-owned dismissal callback.
 *
 */
interface MockCreateModalProps {
  /**
   * Closes the selected new-envelope overlay.
   *
   * @remarks
   * The mock action invokes this callback directly.
   *
   */
  readonly onClose: () => void;
}

/**
 * Props consumed by the isolated envelope-detail surface.
 *
 * @remarks
 * The selected envelope title verifies correct detail selection.
 *
 */
interface MockDetailModalProps {
  /**
   * Selected display-ready envelope.
   *
   * @remarks
   * The modal displays this envelope's title.
   *
   */
  readonly envelope: Envelope;
}

/**
 * Props consumed by the controlled presence fixture.
 *
 * @remarks
 * The wrapper exposes transition completion without browser animation.
 *
 */
interface MockMotionPresenceProps {
  /**
   * Whether the child content remains visible.
   *
   * @remarks
   * Toast closure changes this value before dismissal completes.
   *
   */
  readonly visible: boolean;
  /**
   * Completes the mocked exit transition.
   *
   * @remarks
   * The shell then clears the toast message.
   *
   */
  readonly onExitComplete: () => void;
  /**
   * Toast content presented while visible.
   *
   * @remarks
   * The test inspects the accessible status message.
   *
   */
  readonly children: ReactNode;
}

/**
 * Renders the mocked create modal with its close action.
 *
 * @param props - Dismissal callback supplied by the overlay layer.
 *
 * @param props.onClose - Callback that closes the new-envelope overlay.
 *
 * @returns A focused create-modal test surface.
 *
 * @remarks
 * The isolated surface leaves form behavior to its component unit tests.
 *
 */
function mockCreateModal({ onClose }: MockCreateModalProps) {
  return (
    <div data-testid={createModalTestId}>
      <Button onClick={onClose}>{closeCreateModalButtonLabel}</Button>
    </div>
  );
}

/**
 * Renders the selected envelope title in a focused detail surface.
 *
 * @param props - Envelope selected by the overlay layer.
 *
 * @param props.envelope - Display-ready envelope selected for details.
 *
 * @returns A focused envelope-detail test surface.
 *
 * @remarks
 * The isolated surface exposes only the selected business record.
 *
 */
function mockDetailModal({ envelope }: MockDetailModalProps) {
  return <div data-testid={detailModalTestId}>{envelope.title}</div>;
}

/**
 * Models controlled presence without relying on animation timing.
 *
 * @param props - Visibility, transition callback, and toast content.
 *
 * @param props.visible - Whether toast content remains visible.
 *
 * @param props.onExitComplete - Completes the exit lifecycle.
 *
 * @param props.children - Toast content rendered while visible.
 *
 * @returns A deterministic transition surface.
 *
 * @remarks
 * The completion action remains available after the child starts exiting.
 *
 */
function mockMotionPresence({
  visible,
  onExitComplete,
  children,
}: MockMotionPresenceProps) {
  return (
    <div data-visible={String(visible)}>
      {visible ? children : null}
      <Button onClick={onExitComplete}>{completeToastExitButtonLabel}</Button>
    </div>
  );
}

vi.mock("@nex-ui/react", async (importOriginal) => {
  const actual = await importOriginal<typeof nexUi>();

  return {
    ...actual,
    ["MotionPresence"]: mockMotionPresence,
  };
});

vi.mock("@/app/components/AppMenuPopovers.js", () => ({
  renderMenuPopover: (overlay: string, props: MockMenuPopoverProps) => (
    <div data-menu-overlay={overlay} data-open={String(props.isOpen)}>
      <Button onClick={props.onClose}>{dismissMenuButtonLabel}</Button>
      <Button onClick={props.onExitComplete}>
        {completeMenuExitButtonLabel}
      </Button>
    </div>
  ),
}));

vi.mock("@/modules/envelopes/presentation/index.js", () => ({
  ["CreateEnvelopeModal"]: mockCreateModal,
  ["EnvelopeDetailModal"]: mockDetailModal,
  ["EnvelopeDisplayStatuses"]: {
    ["AwaitingSignature"]: "awaiting_signature",
  },
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    t: (key: string) => key,
  }),
}));

afterEach(cleanup);

/**
 * Creates application props for an initially open profile menu.
 *
 * @remarks
 * Create and navigation actions are unused by the menu-exit tests.
 *
 * @param onClose - Application callback for overlay closure.
 *
 * @param overlay - Overlay selected by the shell.
 *
 * @param envelope - Optional display-ready envelope for detail mode.
 *
 * @returns Props consumed by `AppOverlayLayers`.
 *
 */
function createOverlayProps(
  onClose: () => void,
  overlay: Overlay = profileOverlayName,
  envelope: Envelope | null = null,
) {
  const trigger = document.createElement("button");

  return {
    anchorElement: trigger,
    session: undefined,
    isSessionError: false,
    onRetrySession: vi.fn(),
    overlay,
    selectedEnvelope: envelope,
    toast: "",
    onClose,
    onDismissToast: vi.fn(),
    onCreate: () =>
      Promise.reject(new Error("Envelope creation is not used in this test.")),
    listContacts: vi.fn().mockResolvedValue({ items: [] }),
    onNavigate: vi.fn(),
    onSwitchWorkspace: vi.fn(),
    updateLanguage: vi.fn().mockResolvedValue(true),
    onToast: vi.fn(),
    workspaceId: "workspace-a",
  };
}

it("waits for a menu exit before closing the selected overlay", () => {
  const onClose = vi.fn();
  const { container } = render(
    <AppOverlayLayers {...createOverlayProps(onClose)} />,
  );

  fireEvent.click(
    within(container).getByRole("button", {
      name: completeMenuExitButtonLabel,
    }),
  );
  expect(onClose).not.toHaveBeenCalled();

  fireEvent.click(
    within(container).getByRole("button", {
      name: dismissMenuButtonLabel,
    }),
  );

  expect(
    container.querySelector(`[data-menu-overlay="${profileOverlayName}"]`),
  ).toHaveAttribute("data-open", "false");
  expect(onClose).not.toHaveBeenCalled();

  fireEvent.click(
    within(container).getByRole("button", {
      name: completeMenuExitButtonLabel,
    }),
  );

  expect(onClose).toHaveBeenCalledOnce();
});

it.each(["notifications", "workspace"] as const)(
  "recognizes the %s menu overlay",
  (overlay) => {
    const { container } = render(
      <AppOverlayLayers {...createOverlayProps(vi.fn(), overlay)} />,
    );

    expect(
      container.querySelector(`[data-menu-overlay="${overlay}"]`),
    ).toBeInTheDocument();
  },
);

it("preserves externally closed menus until their exit completes", () => {
  const onClose = vi.fn();
  const initialProps = createOverlayProps(onClose);
  const { container, rerender } = render(
    <AppOverlayLayers {...initialProps} />,
  );

  rerender(
    <AppOverlayLayers {...initialProps} anchorElement={null} overlay={null} />,
  );

  expect(
    container.querySelector(`[data-menu-overlay="${profileOverlayName}"]`),
  ).toHaveAttribute("data-open", "false");

  fireEvent.click(
    within(container).getByRole("button", {
      name: completeMenuExitButtonLabel,
    }),
  );

  expect(
    container.querySelector(`[data-menu-overlay="${profileOverlayName}"]`),
  ).not.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
});

it("does not render a detail modal without a selected envelope", () => {
  const onClose = vi.fn();
  render(<AppOverlayLayers {...createOverlayProps(onClose, "detail")} />);

  expect(screen.queryByTestId(detailModalTestId)).not.toBeInTheDocument();
});

it("renders the selected envelope in its detail modal", () => {
  const onClose = vi.fn();

  render(
    <AppOverlayLayers
      {...createOverlayProps(onClose, "detail", selectedEnvelope)}
    />,
  );
  expect(screen.getByTestId(detailModalTestId)).toHaveTextContent(
    selectedEnvelope.title,
  );
});

it("renders and closes the new-envelope modal", () => {
  const onClose = vi.fn();
  render(<AppOverlayLayers {...createOverlayProps(onClose, "new")} />);

  fireEvent.click(
    screen.getByRole("button", { name: closeCreateModalButtonLabel }),
  );
  expect(onClose).toHaveBeenCalledOnce();
  expect(screen.getByTestId(createModalTestId)).toBeInTheDocument();
});

it("keeps a toast visible until its exit transition completes", () => {
  const onDismissToast = vi.fn();
  const props = createOverlayProps(vi.fn());
  render(
    <AppOverlayLayers
      {...props}
      onDismissToast={onDismissToast}
      toast={toastMessage}
    />,
  );

  expect(screen.getByRole("status")).toHaveTextContent(toastMessage);
  fireEvent.click(screen.getByRole("button", { name: "common:toast.close" }));
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: completeToastExitButtonLabel }),
  );

  expect(onDismissToast).toHaveBeenCalledOnce();
});
