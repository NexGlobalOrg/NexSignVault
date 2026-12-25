import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

/**
 * Persisted state for one mock workspace.
 *
 * @remarks
 * The initialization marker prevents deleted or edited records from being
 * restored by repeated demonstration seeding.
 *
 */
export interface EnvelopeWorkspaceState {
  /**
   * Persisted-state format version.
   *
   * @remarks
   * Adapters reject unsupported versions rather than silently resetting data.
   *
   */
  readonly schemaVersion: 1;

  /**
   * Indicates that the first-use demo seed has completed.
   *
   * @remarks
   * This marker remains true even if all envelope records are later removed.
   *
   */
  readonly initialized: true;

  /**
   * Version of additive mock fixtures applied to this workspace.
   *
   * @remarks
   * Missing values identify legacy state eligible for a one-time additive
   * fixture migration.
   *
   */
  readonly demoFixturesVersion?: number;

  /**
   * Next numeric identifier sequence for new drafts.
   *
   * @remarks
   * The value is persisted so reloads do not reuse an issued identifier.
   *
   */
  readonly nextSequence: number;

  /**
   * Records belonging only to this workspace.
   *
   * @remarks
   * Each item follows the canonical envelope list response schema.
   *
   */
  readonly envelopes: readonly EnvelopeListItem[];
}

/**
 * Storage port for versioned workspace envelope state.
 *
 * @remarks
 * Implementations isolate workspace keys and validate loaded state.
 *
 */
export interface EnvelopeStateStore {
  /**
   * Reads persisted data for one workspace.
   *
   * @remarks
   * Missing state is distinct from an initialized workspace with zero records.
   *
   * @param workspaceId - Stable workspace identifier.
   *
   * @returns The stored state or `null` when it does not exist.
   *
   */
  readonly read: (
    workspaceId: string,
  ) => Promise<EnvelopeWorkspaceState | null>;

  /**
   * Replaces persisted data for one workspace.
   *
   * @remarks
   * Implementations preserve complete state for the requested workspace only.
   *
   * @param workspaceId - Stable workspace identifier.
   *
   * @param state - Complete state to persist atomically at the adapter boundary.
   *
   * @returns A promise that resolves after storage completes.
   *
   */
  readonly write: (
    workspaceId: string,
    state: EnvelopeWorkspaceState,
  ) => Promise<void>;
}
