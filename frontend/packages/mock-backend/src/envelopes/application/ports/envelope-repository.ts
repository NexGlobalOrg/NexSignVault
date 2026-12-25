import type {
  CreateEnvelopeRequest,
  EnvelopeListItem,
} from "@nexsignvault/validation/envelopes";

/**
 * Describes one validated workspace-scoped lifecycle transition.
 *
 * @remarks
 * Grouping transition data keeps the repository boundary explicit as lifecycle
 * operations evolve.
 *
 */
interface EnvelopeTransitionInput {
  /**
   * Stable tenant identifier for the envelope.
   *
   * @remarks
   * Persistence uses this scope for both the read and write operation.
   *
   */
  readonly workspaceId: string;
  /**
   * Stable envelope identifier to transition.
   *
   * @remarks
   * The repository rejects identifiers not found in the selected workspace.
   *
   */
  readonly envelopeId: string;
  /**
   * Target lifecycle status.
   *
   * @remarks
   * The repository validates whether the current state permits this status.
   *
   */
  readonly status: EnvelopeListItem["status"];
  /**
   * ISO timestamp assigned to the transition.
   *
   * @remarks
   * The application supplies this timestamp for deterministic persistence.
   *
   */
  readonly timestamp: string;
}

/**
 * Persistence boundary required by envelope application operations.
 *
 * @remarks
 * Every operation scopes records by workspace; adapters own storage details.
 *
 */
export interface EnvelopeRepository {
  /**
   * Initializes new workspaces and upgrades legacy demo fixtures additively.
   *
   * @remarks
   * Persisted initialization and fixture versions prevent restoring deleted
   * records or replacing user-owned state.
   *
   * @param workspaceId - Stable tenant identifier for the workspace.
   *
   * @param fixtures - Deterministic initial records for an uninitialized store.
   *
   * @param additiveFixtures - Reserved records added once to legacy workspaces.
   *
   * @returns A promise that resolves after initialization is persisted.
   *
   */
  readonly initialize: (
    workspaceId: string,
    fixtures: readonly EnvelopeListItem[],
    additiveFixtures?: readonly EnvelopeListItem[],
  ) => Promise<void>;

  /**
   * Reads all persisted records for one workspace.
   *
   * @remarks
   * The returned collection must not contain records owned by other workspaces.
   *
   * @param workspaceId - Stable tenant identifier for the workspace.
   *
   * @returns The workspace-owned envelope records.
   *
   */
  readonly findAll: (
    workspaceId: string,
  ) => Promise<readonly EnvelopeListItem[]>;

  /**
   * Persists a new draft envelope within one workspace.
   *
   * @remarks
   * Identifier allocation is scoped to the same workspace as the new record.
   *
   * @param workspaceId - Stable tenant identifier for the workspace.
   *
   * @param request - Validated title and recipient data.
   *
   * @param timestamp - ISO timestamp assigned by the application operation.
   *
   * @returns The persisted envelope with its stable identifier.
   *
   */
  readonly create: (
    workspaceId: string,
    request: CreateEnvelopeRequest,
    timestamp: string,
  ) => Promise<EnvelopeListItem>;

  /**
   * Applies a lifecycle transition to one workspace-owned envelope.
   *
   * @remarks
   * The repository validates identity and current state, then persists one
   * updated record with the supplied timestamp.
   *
   * @param input - Workspace identity, target state, and transition time.
   *
   * @returns The persisted envelope in its target state.
   *
   */
  readonly transition: (
    input: EnvelopeTransitionInput,
  ) => Promise<EnvelopeListItem>;
}
