import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Selects standard interactive descendants that can receive dialog focus.
 *
 * @remarks
 * Disabled and visually hidden controls are excluded from keyboard cycling.
 *
 */
const focusableElementSelector = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
].join(", ");

/**
 * Narrows an active element to an HTML element.
 *
 * @remarks
 * Non-HTML active elements cannot be restored by the dialog focus manager.
 *
 * @param element - Current document active element.
 *
 * @returns HTML element, or null when the active element is not an HTMLElement.
 *
 */
function getHtmlElement(element: Element | null): HTMLElement | null {
  const isHtmlElement = element instanceof HTMLElement;

  if (isHtmlElement) {
    return element;
  }

  return null;
}

/**
 * Finds visible, enabled focus targets inside a dialog.
 *
 * @remarks
 * The dialog's own focus target is handled separately when no controls exist.
 *
 * @param dialog - Dialog whose interactive descendants are queried.
 *
 * @returns Visible, enabled focusable descendants in DOM order.
 *
 */
function getFocusableElements(dialog: HTMLElement): HTMLElement[] {
  return [
    ...dialog.querySelectorAll<HTMLElement>(focusableElementSelector),
  ].filter((element) => {
    const isHidden =
      element.hidden || element.getAttribute("aria-hidden") === "true";
    const isDisabled = element.matches(":disabled");
    const style = window.getComputedStyle(element);
    const isVisuallyHidden =
      style.display === "none" || style.visibility === "hidden";

    return !isHidden && !isDisabled && !isVisuallyHidden;
  });
}

/**
 * Describes the first and last focusable dialog elements.
 *
 * @remarks
 * The pair is derived from the current visible focusable descendants.
 *
 */
interface TabFocusBoundary {
  /**
   * First focusable descendant.
   *
   * @remarks
   * Used as the forward-wrap target.
   *
   */
  readonly firstFocusable: HTMLElement;
  /**
   * Last focusable descendant.
   *
   * @remarks
   * Used as the backward-wrap target.
   *
   */
  readonly lastFocusable: HTMLElement;
}

/**
 * Selects the focus target when Tab reaches a dialog boundary.
 *
 * @remarks
 * The native tab order remains unchanged when no boundary wrap is needed.
 *
 * @param event - Keyboard event bubbling from the dialog.
 *
 * @param dialog - Dialog containing the focus cycle.
 *
 * @param boundary - First and last focusable dialog elements.
 *
 * @returns Boundary target, or null when native navigation can continue.
 *
 */
function getTabBoundaryTarget(
  event: KeyboardEvent,
  dialog: HTMLElement,
  boundary: TabFocusBoundary,
): HTMLElement | null {
  const { firstFocusable, lastFocusable } = boundary;
  const activeElement = document.activeElement;
  const isFocusOutsideDialog = !dialog.contains(activeElement);
  const isFocusedOnFirst = activeElement === firstFocusable;
  const isFocusedOnLast = activeElement === lastFocusable;
  const isShiftTab = event.shiftKey;
  const isFocusedOnTabBoundary =
    isFocusOutsideDialog ||
    (isShiftTab && isFocusedOnFirst) ||
    (!isShiftTab && isFocusedOnLast);
  const boundaryTarget = isShiftTab ? lastFocusable : firstFocusable;

  if (isFocusedOnTabBoundary) {
    return boundaryTarget;
  }

  return null;
}

/**
 * Moves dialog focus at keyboard-navigation boundaries.
 *
 * @remarks
 * Tab order remains native except when focus reaches a dialog boundary.
 *
 * @param event - Keyboard event bubbling from the dialog.
 *
 * @param dialog - Dialog containing the focus cycle.
 *
 * @returns Focus is moved only when Tab reaches a dialog boundary.
 *
 */
function handleTabNavigation(event: KeyboardEvent, dialog: HTMLElement): void {
  const focusableElements = getFocusableElements(dialog);
  const hasFocusableElements = focusableElements.length > 0;

  if (!hasFocusableElements) {
    event.preventDefault();
    dialog.focus();
    return;
  }

  const firstFocusable = focusableElements.at(0) ?? dialog;
  const lastFocusable = focusableElements.at(-1) ?? dialog;
  const boundaryTarget = getTabBoundaryTarget(event, dialog, {
    firstFocusable,
    lastFocusable,
  });
  const hasBoundaryTarget = boundaryTarget !== null;

  if (hasBoundaryTarget) {
    event.preventDefault();
    boundaryTarget.focus();
  }
}

/**
 * Handles Escape and Tab keyboard navigation within a dialog.
 *
 * @remarks
 * Escape requests closure; Tab delegates boundary cycling to the dialog helper.
 *
 * @param event - Keyboard event bubbling from the dialog.
 *
 * @param dialog - Dialog containing the focus cycle.
 *
 * @param onClose - Callback invoked when Escape is pressed.
 *
 * @returns The event is handled only for Escape and Tab keys.
 *
 */
function handleDialogKeyDown(
  event: KeyboardEvent,
  dialog: HTMLElement,
  onClose: () => void,
): void {
  const isEscape = event.key === "Escape";

  if (isEscape) {
    event.preventDefault();
    onClose();
    return;
  }

  const isTab = event.key === "Tab";

  if (isTab) {
    handleTabNavigation(event, dialog);
  }
}

/**
 * Creates a dialog keydown handler with a non-null dialog element.
 *
 * @remarks
 * The callback delegates Escape and Tab behavior to the shared handler.
 *
 * @param dialog - Dialog receiving keyboard events.
 *
 * @param onClose - Callback invoked when Escape is pressed.
 *
 * @returns Keydown callback for the dialog element.
 *
 */
function createDialogKeydownHandler(
  dialog: HTMLElement,
  onClose: () => void,
): (event: KeyboardEvent) => void {
  return (event) => {
    handleDialogKeyDown(event, dialog, onClose);
  };
}

/**
 * Preserves the original trigger when a focus effect is reinitialized.
 *
 * @remarks
 * An active descendant must not replace the external restoration target.
 *
 * @param dialog - Dialog that may already contain the active element.
 *
 * @param previousFocus - Previously recorded external focus target.
 *
 * @returns The external active element, or the existing target if focus is inside.
 *
 */
function rememberPreviousFocus(
  dialog: HTMLElement,
  previousFocus: HTMLElement | null,
): HTMLElement | null {
  const activeElement = document.activeElement;
  const isFocusInsideDialog = dialog.contains(activeElement);
  return isFocusInsideDialog ? previousFocus : getHtmlElement(activeElement);
}

/**
 * Places focus on the preferred dialog control or the first available target.
 *
 * @remarks
 * The dialog itself is the fallback when no interactive descendants exist.
 *
 * @param dialog - Dialog receiving initial keyboard focus.
 *
 * @returns Nothing; the selected target is focused.
 *
 */
function focusInitialElement(dialog: HTMLElement): void {
  const preferredFocus = dialog.querySelector<HTMLElement>(
    "[data-dialog-autofocus]",
  );
  const initialFocus =
    preferredFocus ?? getFocusableElements(dialog).at(0) ?? dialog;
  initialFocus.focus();
}

/**
 * Manages initial focus, keyboard containment, and focus restoration for a dialog.
 *
 * @remarks
 * A descendant marked `data-dialog-autofocus` receives initial focus; otherwise
 * the first visible control or the dialog itself is focused.
 *
 * @param dialogRef - Ref attached to the dialog container.
 *
 * @param onClose - Callback invoked when Escape is pressed.
 *
 * @param isEnabled - Whether dialog focus behavior is currently active.
 *
 * @returns Focus is managed while the dialog is enabled and restored on cleanup.
 *
 * @sideEffects Moves DOM focus and registers a keyboard listener on the dialog.
 *
 */
export function useDialogFocus(
  dialogRef: RefObject<HTMLElement>,
  onClose: () => void,
  isEnabled = true,
): void {
  const onCloseRef = useRef(onClose);
  const isEnabledRef = useRef(isEnabled);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    isEnabledRef.current = isEnabled;
  }, [isEnabled]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const shouldSkipDialog = !isEnabled;

    if (shouldSkipDialog) {
      return;
    }

    const dialog = dialogRef.current;

    if (dialog === null) {
      return;
    }

    previousFocusRef.current = rememberPreviousFocus(
      dialog,
      previousFocusRef.current,
    );
    const handleKeyDown = createDialogKeydownHandler(dialog, () => {
      onCloseRef.current();
    });

    focusInitialElement(dialog);
    dialog.addEventListener("keydown", handleKeyDown);

    return () => {
      dialog.removeEventListener("keydown", handleKeyDown);
      const isEffectReinitializing = dialog.isConnected && isEnabledRef.current;
      if (isEffectReinitializing) {
        return;
      }

      const previouslyFocusedElement = previousFocusRef.current;
      previousFocusRef.current = null;
      const canRestoreFocus = previouslyFocusedElement?.isConnected ?? false;

      if (canRestoreFocus) {
        previouslyFocusedElement?.focus();
      }
    };
  }, [dialogRef, isEnabled]);
}
