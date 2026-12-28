import { useRef, useState } from "react";

/**
 * Serializes related actions and exposes the operation currently in progress.
 *
 * @remarks The synchronous guard closes the gap before React can disable UI.
 *
 * @returns The pending action key and a guarded asynchronous runner.
 *
 */
export function usePendingAction() {
  const active = useRef<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  /**
   * Runs an action only when another action in this scope is not pending.
   *
   * @remarks The guard is released after either success or failure.
   *
   * @param key - Identifier used to display the active action's feedback.
   *
   * @param operation - Caller-owned asynchronous work.
   *
   * @returns A promise that settles with the operation.
   *
   */
  async function run(key: string, operation: () => Promise<unknown>) {
    const isBusy = active.current !== null;
    if (isBusy) return;
    active.current = key;
    setPending(key);
    try {
      await operation();
    } finally {
      active.current = null;
      setPending(null);
    }
  }

  return { pending, run };
}
