import { useRef } from "react";

/**
 * Coordinates modal dismissal with a pending form submission.
 *
 * @remarks
 * The shared guard covers validation before pending state renders.
 *
 * @param onClose - Parent callback invoked when dismissal is allowed.
 *
 * @returns The submission guard and guarded close callback.
 *
 */
export function useSubmissionDismissal(onClose: () => void) {
  const isSubmissionInFlight = useRef(false);

  /**
   * Dismisses only when no submission or validation is in flight.
   *
   * @remarks
   * Prevents an outstanding create result from being lost behind a closed form.
   *
   * @returns Nothing; the parent is notified when dismissal is allowed.
   *
   */
  function requestClose(): void {
    const canDismiss = !isSubmissionInFlight.current;
    if (canDismiss) {
      onClose();
    }
  }

  return { isSubmissionInFlight, requestClose };
}
