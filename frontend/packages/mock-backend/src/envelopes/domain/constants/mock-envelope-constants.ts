/**
 * Defines stable configuration for mock envelope storage and identifiers.
 *
 * @remarks
 * These values apply only to development, demonstration, and isolated tests.
 *
 */
export const mockEnvelopeConstants = {
  demoWorkspaceId: "demo-workspace",
  firstSequence: 85,
  maximumSequence: 999,
  sequenceIncrement: 1,
  sequenceWidth: 3,
  demoFixturesVersion: 1,
} as const;
