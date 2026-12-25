import type {
  EnvelopeLifecycleCommand,
  EnvelopeLifecycleResult,
} from "@/modules/envelopes/application/contracts/envelope-lifecycle.js";

/**
 * Application boundary for send and cancel envelope operations.
 *
 * @remarks
 * HTTP, persistence, and mock infrastructure implement this port behind
 * provider-independent application commands and results.
 *
 */
export interface EnvelopeLifecyclePort {
  /**
   * Sends one draft envelope for signature.
   *
   * @remarks
   * The returned result is normalized for provider-independent presentation.
   *
   */
  readonly send: (
    command: EnvelopeLifecycleCommand,
  ) => Promise<EnvelopeLifecycleResult>;

  /**
   * Cancels one eligible envelope.
   *
   * @remarks
   * The returned result is normalized for provider-independent presentation.
   *
   */
  readonly cancel: (
    command: EnvelopeLifecycleCommand,
  ) => Promise<EnvelopeLifecycleResult>;
}
