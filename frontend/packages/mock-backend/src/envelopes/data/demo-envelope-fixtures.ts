import { envelopeStatuses } from "@nexsignvault/contracts";
import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";

/**
 * Number of additional deterministic records used to exercise remote paging.
 *
 * @remarks
 * These records are seeded only for a workspace without persisted state.
 *
 */
const additionalDemoFixtureCount = 25;

/**
 * Lifecycle values cycled across generated demonstration records.
 *
 * @remarks
 * The mix keeps fresh mock collections representative of supported statuses.
 *
 */
const additionalDemoStatusCycle = [
  envelopeStatuses.awaitingSignature,
  envelopeStatuses.inReview,
  envelopeStatuses.expiringSoon,
  envelopeStatuses.completed,
  envelopeStatuses.draft,
] as const;

/**
 * Timestamp shared by the older synthetic demonstration records.
 *
 * @remarks
 * Equal timestamps leave stable identifier tie-breaking visible in list tests.
 *
 */
const additionalDemoFixtureTimestamp = "2025-01-06T10:00:00.000Z";

/**
 * Provides the five original deterministic records used by the mock showcase.
 *
 * @remarks
 * Fixture values are business data, not translated presentation strings.
 *
 */
const initialDemoEnvelopeFixtures: readonly EnvelopeListItem[] = [
  {
    id: "NX-2025-084",
    title: "Services agreement",
    recipientEmail: "mariana.costa@example.test",
    status: envelopeStatuses.awaitingSignature,
    createdAt: "2025-01-08T10:00:00.000Z",
    updatedAt: "2025-01-08T10:48:00.000Z",
  },
  {
    id: "NX-2025-083",
    title: "Commercial proposal",
    recipientEmail: "rafael.mendes@example.test",
    status: envelopeStatuses.inReview,
    createdAt: "2025-01-08T09:00:00.000Z",
    updatedAt: "2025-01-08T09:50:00.000Z",
  },
  {
    id: "NX-2025-082",
    title: "Confidentiality agreement",
    recipientEmail: "ana.oliveira@example.test",
    status: envelopeStatuses.completed,
    createdAt: "2025-01-08T07:00:00.000Z",
    updatedAt: "2025-01-08T09:14:00.000Z",
  },
  {
    id: "NX-2025-081",
    title: "Supply contract",
    recipientEmail: "lucas.ferreira@example.test",
    status: envelopeStatuses.expiringSoon,
    createdAt: "2025-01-07T16:00:00.000Z",
    updatedAt: "2025-01-07T16:42:00.000Z",
  },
  {
    id: "NX-2025-080",
    title: "Regional unit addendum",
    recipientEmail: "beatriz.lima@example.test",
    status: envelopeStatuses.draft,
    createdAt: "2025-01-07T13:00:00.000Z",
    updatedAt: "2025-01-07T14:08:00.000Z",
  },
];

/**
 * Creates deterministic records beyond the first default list page.
 *
 * @remarks
 * Reserved identifiers precede the workspace's next-created sequence and do
 * not replace or mutate any persisted workspace records.
 *
 * @returns Synthetic records with stable IDs, timestamps, recipients, and statuses.
 *
 * @throws {RangeError} If no lifecycle status is available for a generated record.
 *
 */
function createAdditionalDemoFixtures(): readonly EnvelopeListItem[] {
  const firstSyntheticSequence =
    mockEnvelopeConstants.firstSequence -
    mockEnvelopeConstants.sequenceIncrement -
    initialDemoEnvelopeFixtures.length;

  const fixtures: EnvelopeListItem[] = [];

  for (
    let index = 0;
    index < additionalDemoFixtureCount;
    index += mockEnvelopeConstants.sequenceIncrement
  ) {
    const sequenceSuffix = String(
      index + mockEnvelopeConstants.sequenceIncrement,
    ).padStart(mockEnvelopeConstants.sequenceWidth, "0");
    const identifierSequence = firstSyntheticSequence - index;
    const status =
      additionalDemoStatusCycle[index % additionalDemoStatusCycle.length];
    const isStatusUnavailable = status === undefined;

    if (isStatusUnavailable) {
      throw new RangeError("The synthetic envelope status cycle is empty.");
    }

    fixtures.push({
      id: `NX-2025-${String(identifierSequence).padStart(
        mockEnvelopeConstants.sequenceWidth,
        "0",
      )}`,
      title: `Demo agreement ${sequenceSuffix}`,
      recipientEmail: `demo.recipient.${sequenceSuffix}@example.test`,
      status,
      createdAt: additionalDemoFixtureTimestamp,
      updatedAt: additionalDemoFixtureTimestamp,
    });
  }

  return fixtures;
}

/**
 * Reserved records introduced after the original persisted demo seed.
 *
 * @remarks
 * Legacy workspaces receive these records once, without overwriting matching
 * user-owned IDs or restoring them after later deletion.
 *
 */
export const additionalDemoEnvelopeFixtures = createAdditionalDemoFixtures();

/**
 * Full first-use mock collection, including enough records for page two.
 *
 * @remarks
 * New workspaces receive the original examples and the reserved pagination
 * fixtures in one initialization write.
 *
 */
export const demoEnvelopeFixtures: readonly EnvelopeListItem[] = [
  ...initialDemoEnvelopeFixtures,
  ...additionalDemoEnvelopeFixtures,
];
