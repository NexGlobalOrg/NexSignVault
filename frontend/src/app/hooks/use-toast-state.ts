import { useEffect, useRef, useState } from "react";

/**
 * Sets the duration of a visible toast notification.
 *
 * @remarks
 * A later toast replaces the previous timer and message.
 *
 */
const TOAST_DURATION_MS = 3200;

/**
 * Owns a dismissible toast and its browser timer.
 *
 * @remarks
 * Replacing or clearing a toast cancels its pending timer so an older message
 * cannot dismiss a newer notification.
 *
 * @returns Toast text and actions for showing or clearing it.
 *
 */
export function useToastState() {
  const [message, setMessage] = useState("");
  const toastTimer = useRef<number | null>(null);

  /**
   * Cancels the current timer when one is active.
   *
   * @remarks
   * The ref is reset after cancellation.
   *
   * @returns Any pending browser timer is cancelled.
   *
   */
  function clearTimer(): void {
    const timerId = toastTimer.current;
    const hasPendingTimer = timerId !== null;

    if (hasPendingTimer) {
      window.clearTimeout(timerId);
      toastTimer.current = null;
    }
  }

  /**
   * Clears the visible toast and its pending timer.
   *
   * @remarks
   * Explicit dismissal prevents a stale timer from affecting later messages.
   *
   * @returns The toast and its timer are cleared.
   *
   */
  function clearToast(): void {
    clearTimer();
    setMessage("");
  }

  /**
   * Displays a message and schedules its dismissal.
   *
   * @remarks
   * Any earlier toast timer is cancelled before the new message is shown.
   *
   * @param nextMessage - Localized text to display.
   *
   * @returns The toast is displayed and scheduled for dismissal.
   *
   */
  function showToast(nextMessage: string): void {
    clearTimer();
    setMessage(nextMessage);
    toastTimer.current = window.setTimeout(() => {
      setMessage("");
      toastTimer.current = null;
    }, TOAST_DURATION_MS);
  }

  useEffect(
    () => () => {
      const timerId = toastTimer.current;
      const hasPendingTimer = timerId !== null;

      if (hasPendingTimer) {
        window.clearTimeout(timerId);
      }
    },
    [],
  );

  return { clearToast, message, showToast };
}
