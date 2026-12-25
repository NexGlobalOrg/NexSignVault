import type {
  EnvelopeCreateCommand,
  EnvelopeCreationResult,
} from "@/modules/envelopes/application/contracts/envelope-creation.js";

/**
 * Application boundary for creating an envelope.
 *
 * @remarks
 * Infrastructure providers implement this port; consumers depend only on the
 * request and result contracts.
 *
 */
export interface EnvelopeCreationPort {
  /**
   * Creates one envelope from validated application input.
   *
   * @remarks
   * Implementations normalize provider-specific responses into the shared
   * application result contract.
   *
   * @param request - Envelope title and recipient data to create.
   *
   * @returns The created-envelope result or a normalized failure.
   *
   */
  readonly create: (
    request: EnvelopeCreateCommand,
  ) => Promise<EnvelopeCreationResult>;
}
