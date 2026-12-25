import type {
  EnvelopeStateStore,
  EnvelopeWorkspaceState,
} from "@/envelopes/application/ports/envelope-state-store.js";

/**
 * Isolated in-memory state store for deterministic application tests.
 *
 * @remarks
 * Every instance owns an independent workspace map and survives only for its
 * test lifecycle.
 *
 */
export class MemoryEnvelopeStateStore implements EnvelopeStateStore {
  /**
   * Stores each test workspace independently.
   *
   * @remarks
   * Values are cloned on reads and writes to prevent test callers mutating them.
   *
   */
  private readonly workspaceStates = new Map<string, EnvelopeWorkspaceState>();

  /**
   * Reads a cloned state for one workspace.
   *
   * @remarks
   * Clone failures reject the asynchronous persistence operation.
   *
   * @param workspaceId - Stable workspace identifier.
   *
   * @returns A defensive state copy, or `null` when absent.
   *
   */
  read(workspaceId: string): Promise<EnvelopeWorkspaceState | null> {
    return Promise.resolve().then(() => {
      const state = this.workspaceStates.get(workspaceId);
      const isWorkspaceMissing = state === undefined;

      if (isWorkspaceMissing) {
        return null;
      }

      return structuredClone(state);
    });
  }

  /**
   * Replaces the state for one workspace with a defensive copy.
   *
   * @remarks
   * The returned promise preserves the store's asynchronous port contract.
   *
   * @param workspaceId - Stable workspace identifier.
   *
   * @param state - State to persist for this test instance.
   *
   * @returns A promise that resolves after the state is stored.
   *
   */
  write(workspaceId: string, state: EnvelopeWorkspaceState): Promise<void> {
    return Promise.resolve().then(() => {
      this.workspaceStates.set(workspaceId, structuredClone(state));
    });
  }

  /**
   * Removes persisted data for one workspace in the current test instance.
   *
   * @remarks
   * Other workspace entries remain available to the test.
   *
   * @param workspaceId - Stable workspace identifier.
   *
   * @returns A promise that resolves after the workspace entry is cleared.
   *
   */
  clearWorkspace(workspaceId: string): Promise<void> {
    return Promise.resolve().then(() => {
      this.workspaceStates.delete(workspaceId);
    });
  }

  /**
   * Clears every workspace entry for a fully isolated test reset.
   *
   * @remarks
   * No state is shared between distinct store instances.
   *
   * @returns A promise that resolves after all in-memory state is removed.
   *
   */
  clear(): Promise<void> {
    return Promise.resolve().then(() => {
      this.workspaceStates.clear();
    });
  }
}
