import { z } from "zod";

import { envelopeListItemSchema } from "@nexsignvault/validation/envelopes";

import { MockPersistenceError } from "@/envelopes/application/errors/mock-persistence-error.js";
import type { EnvelopeWorkspaceState } from "@/envelopes/application/ports/envelope-state-store.js";
import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";

/**
 * Validates persisted mock envelope data before it is read or migrated.
 *
 * @remarks
 * The schema is shared by the IndexedDB adapter and the legacy migration path.
 *
 */
const envelopeWorkspaceStateSchema = z.strictObject({
  schemaVersion: z.literal(1),
  initialized: z.literal(true),
  demoFixturesVersion: z.number().int().min(0).optional().default(0),
  nextSequence: z
    .number()
    .int()
    .min(mockEnvelopeConstants.firstSequence)
    .max(
      mockEnvelopeConstants.maximumSequence +
        mockEnvelopeConstants.sequenceIncrement,
    ),
  envelopes: z.array(envelopeListItemSchema),
});

/**
 * Parses persisted workspace state and reports corrupt values explicitly.
 *
 * @remarks
 * This validation is shared by IndexedDB reads, writes, and legacy migration.
 *
 * @param value - Untrusted value read from browser persistence.
 *
 * @returns A validated workspace state.
 *
 * @throws {MockPersistenceError} If the value does not match the stored schema.
 *
 */
export function parseEnvelopeWorkspaceState(
  value: unknown,
): EnvelopeWorkspaceState {
  const result = envelopeWorkspaceStateSchema.safeParse(value);
  const isStateValid = result.success;

  if (!isStateValid) {
    throw new MockPersistenceError(
      `Stored mock envelope state failed validation: ${result.error.issues.length} issue(s).`,
    );
  }

  return result.data;
}

/**
 * Builds the key used by the former local-storage adapter.
 *
 * @remarks
 * The key is retained only to find and safely migrate existing browser data.
 *
 * @param workspaceId - Stable identifier for the workspace being migrated.
 *
 * @returns The versioned legacy storage key.
 *
 */
export function getLegacyEnvelopeStorageKey(workspaceId: string): string {
  return `nexdoc.mock.envelopes.v1.${encodeURIComponent(workspaceId)}`;
}
