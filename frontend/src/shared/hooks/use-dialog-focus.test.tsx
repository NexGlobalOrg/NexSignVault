import { Button, TextInput } from "@nex-ui/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { useDialogFocus } from "@/shared/hooks/use-dialog-focus.js";

/**
 * Renders an interactive dialog harness for focus-management tests.
 *
 * @remarks
 * The harness unmounts its dialog when Escape is handled.
 *
 * @returns The dialog trigger and its conditionally rendered contents.
 *
 */
function DialogFocusHarness() {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  /**
   * Closes the dialog through its owning state update.
   *
   * @remarks
   * Escape handling invokes this callback through the focus hook.
   *
   * @returns The dialog state is set to closed.
   *
   */
  const closeDialog = () => {
    setIsOpen(false);
  };

  useDialogFocus(dialogRef, closeDialog, isOpen);

  return (
    <>
      <Button
        onClick={() => {
          setIsOpen(true);
        }}
      >
        Open dialog
      </Button>
      {isOpen && (
        <section
          aria-label="Focus test dialog"
          ref={dialogRef}
          role="dialog"
          tabIndex={-1}
        >
          <Button>First action</Button>
          <Button>Last action</Button>
        </section>
      )}
    </>
  );
}

/**
 * Keeps a dialog mounted while its focus management is toggled.
 *
 * @remarks
 * The persistent element exercises disabled focus management separately from unmounting.
 *
 * @param props - Focus management state and blur observer.
 *
 * @param props.enabled - Whether the dialog owns focus.
 *
 * @param props.onBlur - Observer for unintended initial blur events.
 *
 * @returns A focus-managed dialog with one input.
 *
 */
function PersistentDialog({
  enabled,
  onBlur,
}: {
  /**
   * Enables focus management without unmounting the dialog.
   *
   * @remarks The dialog stays mounted when this is false.
   *
   */
  readonly enabled: boolean;
  /**
   * Receives blur events from the initially focused input.
   *
   * @remarks Used to detect unintended focus restoration.
   *
   */
  readonly onBlur: () => void;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(dialogRef, onBlur, enabled);
  return (
    <section aria-label="Persistent dialog" ref={dialogRef} role="dialog">
      <TextInput aria-label="Initial input" onBlur={onBlur} />
    </section>
  );
}

afterEach(cleanup);

it("preserves focus through Strict Mode initialization and restores it when disabled", () => {
  render(<Button>Open</Button>);
  const trigger = screen.getByRole("button", { name: "Open" });
  trigger.focus();
  const onBlur = vi.fn();
  const { rerender } = render(
    <StrictMode>
      <PersistentDialog enabled onBlur={onBlur} />
    </StrictMode>,
  );

  expect(document.activeElement).toBe(screen.getByLabelText("Initial input"));
  expect(onBlur).not.toHaveBeenCalled();
  rerender(
    <StrictMode>
      <PersistentDialog enabled={false} onBlur={onBlur} />
    </StrictMode>,
  );
  expect(document.activeElement).toBe(trigger);
});

it("restores the original trigger when a Strict Mode dialog unmounts", () => {
  render(<Button>Open</Button>);
  const trigger = screen.getByRole("button", { name: "Open" });
  trigger.focus();
  const { unmount } = render(
    <StrictMode>
      <PersistentDialog enabled onBlur={vi.fn()} />
    </StrictMode>,
  );
  unmount();
  expect(document.activeElement).toBe(trigger);
});

it("contains keyboard focus and restores it after Escape closes the dialog", () => {
  render(<DialogFocusHarness />);
  const trigger = screen.getByRole("button", { name: "Open dialog" });
  trigger.focus();
  fireEvent.click(trigger);

  const dialog = screen.getByRole("dialog", { name: "Focus test dialog" });
  const firstAction = screen.getByRole("button", { name: "First action" });
  const lastAction = screen.getByRole("button", { name: "Last action" });

  expect(document.activeElement).toBe(firstAction);
  fireEvent.keyDown(firstAction, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(lastAction);
  fireEvent.keyDown(lastAction, { key: "Tab" });
  expect(document.activeElement).toBe(firstAction);

  fireEvent.keyDown(dialog, { key: "Escape" });

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
