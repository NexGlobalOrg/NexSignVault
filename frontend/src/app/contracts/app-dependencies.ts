import type { SessionPort } from "@/app/contracts/session-port.js";
import type { ContactPort } from "@/modules/contacts/application/index.js";
import type {
  EnvelopeCreationPort,
  EnvelopeListPort,
  EnvelopeLifecyclePort,
} from "@/modules/envelopes/application/index.js";
import type { GlobalSearchPort } from "@/modules/global-search/application/index.js";

/**
 * Capabilities required by the composed application state.
 *
 * @remarks
 * Composition binds application ports to the configured HTTP adapters.
 *
 */
export interface AppDependencies {
  /**
   * Loads the authenticated user's current session context.
   *
   * @remarks
   * The shell receives validated user and workspace data through HTTP.
   *
   */
  readonly getCurrentSession: SessionPort["getCurrentSession"];
  /**
   * Updates validated session presentation preferences.
   *
   * @remarks
   * The shell delegates language changes to the session HTTP port.
   *
   */
  readonly updateSessionPreferences: SessionPort["updatePreferences"];

  /**
   * Creates envelopes through the application-owned creation port.
   *
   * @remarks
   * Infrastructure details remain outside presentation and app state.
   *
   */
  readonly createEnvelope: EnvelopeCreationPort["create"];

  /**
   * Queries envelopes through the application-owned list port.
   *
   * @remarks
   * Server-side filtering, pagination, and summary counts remain canonical.
   *
   */
  readonly listEnvelopes: EnvelopeListPort["list"];

  /**
   * Sends a draft envelope through the lifecycle application port.
   *
   * @remarks
   * Presentation receives stable success and failure results only.
   *
   */
  readonly sendEnvelope: EnvelopeLifecyclePort["send"];

  /**
   * Cancels an eligible envelope through the lifecycle application port.
   *
   * @remarks
   * Presentation receives stable success and failure results only.
   *
   */
  readonly cancelEnvelope: EnvelopeLifecyclePort["cancel"];

  /**
   * Searches persisted workspace envelopes for the global-search feature.
   *
   * @remarks
   * The feature supplies workspace scope and request cancellation.
   *
   */
  readonly searchGlobal: GlobalSearchPort["search"];

  /**
   * Lists contacts for the envelope recipient picker.
   *
   * @remarks
   * The envelope form receives this capability through application composition.
   *
   */
  readonly listContacts: ContactPort["list"];
}
