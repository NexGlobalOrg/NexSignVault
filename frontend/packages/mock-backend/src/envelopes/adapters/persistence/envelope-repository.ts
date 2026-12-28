import { ErrorCodes, envelopeStatuses } from "@nexsignvault/contracts";
import {
  envelopeListItemSchema,
  type CreateEnvelopeRequest,
  type EnvelopeListItem,
} from "@nexsignvault/validation/envelopes";

import { EnvelopeLifecycleError } from "@/envelopes/application/errors/envelope-lifecycle-error.js";
import { MockPersistenceError } from "@/envelopes/application/errors/mock-persistence-error.js";
import type { EnvelopeRepository } from "@/envelopes/application/ports/envelope-repository.js";
import type {
  EnvelopeStateStore,
  EnvelopeWorkspaceState,
} from "@/envelopes/application/ports/envelope-state-store.js";
import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";

/**
 * Message shared by lifecycle failures for missing workspace-owned records.
 *
 * @remarks
 * A common message keeps missing state and missing record behavior consistent.
 *
 */
const missingWorkspaceEnvelopeMessage =
  "Envelope was not found in the requested workspace.";

/**
 * Collects dependencies and domain input for a workspace record creation.
 *
 * @remarks
 * Grouping these values keeps the repository operation's call signature small.
 *
 */
interface CreateWorkspaceEnvelopeInput {
  /**
   * Workspace-state persistence adapter.
   *
   * @remarks
   * The adapter reads and replaces only the selected workspace state.
   *
   */
  readonly store: EnvelopeStateStore;

  /**
   * Workspace that owns the new record.
   *
   * @remarks
   * Its sequence and envelope collection are isolated from other workspaces.
   *
   */
  readonly workspaceId: string;

  /**
   * Validated title and recipient data.
   *
   * @remarks
   * The request is accepted only after boundary validation.
   *
   */
  readonly request: CreateEnvelopeRequest;

  /**
   * ISO timestamp assigned by the application operation.
   *
   * @remarks
   * The timestamp is used for both creation and update metadata.
   *
   */
  readonly timestamp: string;
}

/**
 * Dependencies and seed records used by workspace initialization.
 *
 * @remarks
 * New and legacy workspaces receive distinct fixture policies.
 *
 */
interface InitializeWorkspaceInput {
  /**
   * Persistence boundary for the selected workspace.
   *
   * @remarks
   * Reads and writes go through this adapter so initialization stays storage-agnostic.
   *
   */
  readonly store: EnvelopeStateStore;
  /**
   * Stable identifier of the workspace being initialized.
   *
   * @remarks
   * The identifier scopes all seed and migration operations to one workspace.
   *
   */
  readonly workspaceId: string;
  /**
   * Complete fixture collection used only for a new workspace.
   *
   * @remarks
   * Existing workspaces are not replaced with this initial collection.
   *
   */
  readonly fixtures: readonly EnvelopeListItem[];
  /**
   * Reserved fixtures appended once to a legacy workspace.
   *
   * @remarks
   * The migration checks IDs before appending to preserve existing records.
   *
   */
  readonly additiveFixtures: readonly EnvelopeListItem[];
}

/**
 * State and reserved records required by the legacy seed upgrade.
 *
 * @remarks
 * The existing state is the source of truth for all user-owned data.
 *
 */
interface AddMissingDemoFixturesInput {
  /**
   * Persistence boundary for the selected workspace.
   *
   * @remarks
   * The adapter persists the migrated state only when the fixture version advances.
   *
   */
  readonly store: EnvelopeStateStore;
  /**
   * Stable identifier of the workspace being upgraded.
   *
   * @remarks
   * It ensures the additive migration cannot affect another workspace.
   *
   */
  readonly workspaceId: string;
  /**
   * Existing state that must remain intact except for absent seed records.
   *
   * @remarks
   * User-created and user-modified records remain authoritative during migration.
   *
   */
  readonly state: EnvelopeWorkspaceState;
  /**
   * Reserved fixture records associated with the current seed version.
   *
   * @remarks
   * Only records absent from the existing workspace are eligible for insertion.
   *
   */
  readonly additiveFixtures: readonly EnvelopeListItem[];
}

/**
 * Adds reserved demo records once without replacing workspace-owned data.
 *
 * @remarks
 * A fixture version distinguishes a first-use seed from a one-time additive
 * upgrade of previously initialized workspaces.
 *
 * @param input - Persistence boundary and fixture policy for the workspace.
 *
 * @returns A promise that resolves after first-use state is persisted.
 *
 */
async function initializeWorkspace(
  input: InitializeWorkspaceInput,
): Promise<void> {
  const { store, workspaceId, fixtures, additiveFixtures } = input;
  const existingState = await store.read(workspaceId);
  const isWorkspaceInitialized = existingState !== null;

  if (isWorkspaceInitialized) {
    await addMissingDemoFixtures({
      store,
      workspaceId,
      state: existingState,
      additiveFixtures,
    });
    return;
  }

  const initialState: EnvelopeWorkspaceState = {
    schemaVersion: 1,
    initialized: true,
    demoFixturesVersion: mockEnvelopeConstants.demoFixturesVersion,
    nextSequence: mockEnvelopeConstants.firstSequence,
    envelopes: [...fixtures],
  };
  await store.write(workspaceId, initialState);
}

/**
 * Appends only absent reserved fixtures to a legacy workspace once.
 *
 * @remarks
 * Existing records, identifier sequences, and later user deletions remain intact.
 *
 * @param input - Existing workspace and reserved fixture data.
 *
 * @returns A promise that resolves after the versioned state is persisted.
 *
 */
async function addMissingDemoFixtures(
  input: AddMissingDemoFixturesInput,
): Promise<void> {
  const { store, workspaceId, state, additiveFixtures } = input;
  const hasCurrentDemoFixtureVersion =
    state.demoFixturesVersion === mockEnvelopeConstants.demoFixturesVersion;

  if (hasCurrentDemoFixtureVersion) {
    return;
  }

  const existingEnvelopeIds = new Set(state.envelopes.map(({ id }) => id));
  const missingFixtures = additiveFixtures.filter(
    ({ id }) => !existingEnvelopeIds.has(id),
  );
  const upgradedState: EnvelopeWorkspaceState = {
    ...state,
    demoFixturesVersion: mockEnvelopeConstants.demoFixturesVersion,
    envelopes: [...state.envelopes, ...missingFixtures],
  };
  await store.write(workspaceId, upgradedState);
}

/**
 * Retrieves records belonging only to the requested workspace.
 *
 * @remarks
 * A workspace without persisted state has no records until it is initialized.
 *
 * @param store - Workspace-state persistence adapter.
 *
 * @param workspaceId - Stable identifier whose records are requested.
 *
 * @returns Persisted workspace records or an empty collection.
 *
 */
async function findWorkspaceEnvelopes(
  store: EnvelopeStateStore,
  workspaceId: string,
): Promise<readonly EnvelopeListItem[]> {
  const state = await store.read(workspaceId);
  return state?.envelopes ?? [];
}

/**
 * Creates and validates a draft record with a stable workspace sequence.
 *
 * @remarks
 * The timestamp is an ISO value supplied by the application use case.
 *
 * @param request - Validated title and recipient data.
 *
 * @param timestamp - ISO timestamp assigned to the new record.
 *
 * @param sequence - Unique numeric identifier sequence for this workspace.
 *
 * @returns A validated envelope list item.
 *
 * @throws {MockPersistenceError} If the generated record fails validation.
 *
 */
function createEnvelopeRecord(
  request: CreateEnvelopeRequest,
  timestamp: string,
  sequence: number,
): EnvelopeListItem {
  const sequenceText = String(sequence).padStart(
    mockEnvelopeConstants.sequenceWidth,
    "0",
  );
  const year = new Date(timestamp).getUTCFullYear();
  const candidate = {
    id: `NX-${year}-${sequenceText}`,
    title: request.title,
    recipientEmail: request.recipientEmail,
    status: envelopeStatuses.draft,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  const result = envelopeListItemSchema.safeParse(candidate);
  const isEnvelopeValid = result.success;

  if (!isEnvelopeValid) {
    throw new MockPersistenceError(
      `Created envelope failed validation: ${result.error.issues.length} issue(s).`,
    );
  }

  return result.data;
}

/**
 * Persists a new draft and advances the workspace-local sequence.
 *
 * @remarks
 * The next state is written only after the new record passes schema validation.
 *
 * @param input - Store, workspace, validated request, and creation timestamp.
 *
 * @param input.store - Workspace-state persistence adapter.
 *
 * @param input.workspaceId - Workspace that owns the new record.
 *
 * @param input.request - Validated title and recipient data.
 *
 * @param input.timestamp - ISO timestamp assigned by the application operation.
 *
 * @returns The persisted draft record.
 *
 * @throws {MockPersistenceError} If the sequence is exhausted or validation
 * rejects the generated record.
 *
 */
async function createWorkspaceEnvelope(
  input: CreateWorkspaceEnvelopeInput,
): Promise<EnvelopeListItem> {
  const { store, workspaceId, request, timestamp } = input;
  const storedState = await store.read(workspaceId);
  const state: EnvelopeWorkspaceState = storedState ?? {
    schemaVersion: 1,
    initialized: true,
    nextSequence: mockEnvelopeConstants.firstSequence,
    envelopes: [],
  };
  const isSequenceExhausted =
    state.nextSequence > mockEnvelopeConstants.maximumSequence;

  if (isSequenceExhausted) {
    throw new MockPersistenceError(
      "The mock envelope identifier sequence is exhausted.",
    );
  }

  const envelope = createEnvelopeRecord(request, timestamp, state.nextSequence);
  const nextState: EnvelopeWorkspaceState = {
    ...state,
    nextSequence: state.nextSequence + mockEnvelopeConstants.sequenceIncrement,
    envelopes: [envelope, ...state.envelopes],
  };
  await store.write(workspaceId, nextState);
  return envelope;
}

/**
 * Builds a workspace-isolated repository over a persistence adapter.
 *
 * @remarks
 * All records and identifier sequences remain scoped to their workspace.
 *
 * @param store - Workspace-keyed state persistence implementation.
 *
 * @returns Repository implementing workspace-scoped envelope operations.
 *
 */
export function createEnvelopeRepository(
  store: EnvelopeStateStore,
): EnvelopeRepository {
  return {
    initialize: (workspaceId, fixtures, additiveFixtures = []) =>
      initializeWorkspace({
        store,
        workspaceId,
        fixtures,
        additiveFixtures,
      }),
    findAll: (workspaceId) => findWorkspaceEnvelopes(store, workspaceId),
    create: (workspaceId, request, timestamp) =>
      createWorkspaceEnvelope({ store, workspaceId, request, timestamp }),
    transition: createTransitionOperation(store),
  };
}

/**
 * Builds a workspace-scoped lifecycle transition operation.
 *
 * @remarks
 * The returned operation validates current state before persisting a
 * schema-validated replacement record.
 *
 * @param store - Workspace-keyed state persistence implementation.
 *
 * @returns A repository transition operation.
 *
 */
function createTransitionOperation(
  store: EnvelopeStateStore,
): EnvelopeRepository["transition"] {
  return async ({ workspaceId, envelopeId, status, timestamp }) => {
    const state = await store.read(workspaceId);
    const isWorkspaceStateMissing = state === null;
    if (isWorkspaceStateMissing) {
      throw new EnvelopeLifecycleError(
        missingWorkspaceEnvelopeMessage,
        ErrorCodes.EnvelopeNotFound,
      );
    }

    const envelope = state.envelopes.find(
      (candidate) => candidate.id === envelopeId,
    );
    const isEnvelopeMissing = envelope === undefined;
    if (isEnvelopeMissing) {
      throw new EnvelopeLifecycleError(
        missingWorkspaceEnvelopeMessage,
        ErrorCodes.EnvelopeNotFound,
      );
    }

    validateLifecycleTransition(envelope, status);

    const updatedEnvelope: EnvelopeListItem = {
      ...envelope,
      status,
      updatedAt: timestamp,
    };
    const envelopeResult = envelopeListItemSchema.safeParse(updatedEnvelope);
    const isTransitionResultInvalid = !envelopeResult.success;
    if (isTransitionResultInvalid) {
      throw new MockPersistenceError(
        `Envelope lifecycle transition failed validation: ${envelopeResult.error.issues.length} issue(s).`,
      );
    }

    await store.write(workspaceId, {
      ...state,
      envelopes: state.envelopes.map((candidate) => {
        const isCurrentEnvelope = candidate.id === envelopeId;
        return isCurrentEnvelope ? envelopeResult.data : candidate;
      }),
    });
    return envelopeResult.data;
  };
}

/**
 * Rejects lifecycle transitions that are not valid for the envelope state.
 *
 * @remarks
 * Only drafts can be sent, while cancellation is restricted to in-flight
 * statuses recognized by the envelope contract.
 *
 * @param envelope - Current workspace-owned envelope.
 *
 * @param targetStatus - Status requested by the application operation.
 *
 * @returns Nothing when the transition is allowed.
 *
 * @throws {EnvelopeLifecycleError} When the requested status is invalid for
 * the current envelope state.
 *
 */
function validateLifecycleTransition(
  envelope: EnvelopeListItem,
  targetStatus: EnvelopeListItem["status"],
): void {
  const isSendTarget = targetStatus === envelopeStatuses.awaitingSignature;
  const shouldRejectResend =
    isSendTarget && envelope.status !== envelopeStatuses.draft;
  if (shouldRejectResend) {
    throw new EnvelopeLifecycleError(
      "Envelope has already been sent.",
      ErrorCodes.EnvelopeAlreadySent,
    );
  }

  const cancellableStatuses: readonly EnvelopeListItem["status"][] = [
    envelopeStatuses.awaitingSignature,
    envelopeStatuses.expiringSoon,
    envelopeStatuses.inReview,
  ];
  const isCancelTarget = targetStatus === envelopeStatuses.cancelled;
  const shouldRejectCancellation =
    isCancelTarget && !cancellableStatuses.includes(envelope.status);
  if (shouldRejectCancellation) {
    throw new EnvelopeLifecycleError(
      "Envelope cannot transition to cancelled.",
      ErrorCodes.InvalidEnvelopeTransition,
    );
  }
}
