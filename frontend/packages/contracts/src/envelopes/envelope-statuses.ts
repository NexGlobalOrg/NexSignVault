import type { components } from "@nexsignvault/contracts/generated";

/**
 * Stable envelope statuses shared by API, application, and presentation code.
 *
 * @remarks
 * These values are machine-readable business state; user-facing labels belong
 * to the frontend locale resources.
 *
 */
export const envelopeStatuses = {
  awaitingSignature: "awaiting_signature",
  cancelled: "cancelled",
  completed: "completed",
  draft: "draft",
  expired: "expired",
  expiringSoon: "expiring_soon",
  inReview: "in_review",
} as const satisfies Record<string, components["schemas"]["EnvelopeStatus"]>;

/**
 * Lists statuses included in the aggregate in-progress count and filter.
 *
 * @remarks
 * These classifications are shared business semantics, not mock fixture data.
 *
 */
export const inProgressEnvelopeStatuses: readonly components["schemas"]["EnvelopeStatus"][] =
  [
    envelopeStatuses.awaitingSignature,
    envelopeStatuses.expiringSoon,
    envelopeStatuses.inReview,
  ];

/**
 * Represents an envelope status declared in the OpenAPI contract.
 *
 * @remarks
 * The generated API schema remains the authoritative type source.
 *
 */
export type EnvelopeStatus = components["schemas"]["EnvelopeStatus"];
