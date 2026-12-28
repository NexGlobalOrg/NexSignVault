import type { EnvelopeControllerResponse } from "@/envelopes/application/controllers/controller-response.js";
import {
  handleCreateRequest,
  handleGlobalSearchRequest,
  handleListRequest,
  handleTransitionRequest,
} from "@/envelopes/application/controllers/envelope-controller-operations.js";
import type { EnvelopeRepository } from "@/envelopes/application/ports/envelope-repository.js";
import {
  cancelEnvelopeUseCase,
  createEnvelopeUseCase,
  listEnvelopesUseCase,
  searchEnvelopesUseCase,
  sendEnvelopeUseCase,
} from "@/envelopes/application/use-cases/envelope-use-cases.js";

export type { EnvelopeControllerResponse } from "@/envelopes/application/controllers/controller-response.js";

/**
 * Describes untrusted list request data received from the HTTP adapter.
 *
 * @remarks
 * Query values remain unknown until shared validation normalizes them.
 *
 */
export interface ListEnvelopeControllerInput {
  /**
   * Workspace header supplied by the request.
   *
   * @remarks
   * A missing value is rejected before repository access.
   *
   */
  readonly workspaceId: string | null;
  /**
   * Raw URL query parameters.
   *
   * @remarks
   * The shared list schema applies defaults and constraints.
   *
   */
  readonly query: Readonly<Record<string, unknown>>;
}

/**
 * Describes untrusted workspace and query data for global search.
 *
 * @remarks
 * Values are normalized by the shared contract before repository access.
 *
 */
export interface GlobalSearchControllerInput {
  /**
   * Workspace header required to scope every search request.
   *
   * @remarks
   * Missing identity is rejected before the search use case runs.
   *
   */
  readonly workspaceId: string | null;
  /**
   * Raw URL query parameters validated by the shared search schema.
   *
   * @remarks
   * Query fields remain unknown until canonical validation succeeds.
   *
   */
  readonly query: Readonly<Record<string, unknown>>;
}

/**
 * Describes untrusted create request data received from the HTTP adapter.
 *
 * @remarks
 * JSON parsing is performed by the adapter and its outcome is explicit.
 *
 */
export interface CreateEnvelopeControllerInput {
  /**
   * Optional workspace header accepted by the legacy create operation.
   *
   * @remarks
   * Missing identity uses the documented demo workspace for compatibility.
   *
   */
  readonly workspaceId: string | null;
  /**
   * Parsed body value supplied by the transport adapter.
   *
   * @remarks
   * The create schema validates every field and rejects unknown properties.
   *
   */
  readonly body: unknown;
  /**
   * Whether the request body was valid JSON.
   *
   * @remarks
   * Invalid JSON receives a stable problem response before schema validation.
   *
   */
  readonly isJsonValid: boolean;
}

/**
 * Describes untrusted send/cancel lifecycle request data.
 *
 * @remarks
 * Both values are validated before repository access.
 *
 */
export interface TransitionEnvelopeControllerInput {
  /**
   * Workspace header supplied with the lifecycle request.
   *
   * @remarks
   * Lifecycle operations require this identity to prevent cross-tenant access.
   *
   */
  readonly workspaceId: string | null;
  /**
   * Envelope identifier extracted from the canonical URL path.
   *
   * @remarks
   * The controller validates the identifier before repository access.
   *
   */
  readonly envelopeId: string;
}

/**
 * Represents either a validated application command or an API problem response.
 *
 * @remarks
 * The discriminated result prevents invalid input from reaching use cases.
 *
 * @typeParam TCommand - Validated application command carried by success.
 *
 */
export type ControllerValidationResult<TCommand> =
  | {
      /**
       * Indicates the input passed validation.
       *
       * @remarks
       * A command is present only for this branch.
       *
       */
      readonly isValid: true;
      /**
       * Validated command supplied to an application use case.
       *
       * @remarks
       * The command contains normalized values from shared schemas.
       *
       */
      readonly command: TCommand;
    }
  | {
      /**
       * Indicates the input failed validation.
       *
       * @remarks
       * A problem response is present only for this branch.
       *
       */
      readonly isValid: false;
      /**
       * API response describing the validation failure.
       *
       * @remarks
       * The response uses stable Problem Details data.
       *
       */
      readonly response: EnvelopeControllerResponse;
    };

/**
 * Provides controller operations independent of MSW and browser APIs.
 *
 * @remarks
 * Input values represent parsed HTTP data; handlers only adapt requests to
 * these operations and serialize their responses.
 *
 */
export interface EnvelopeController {
  /**
   * Lists envelopes for a validated workspace and query.
   *
   * @remarks
   * The list operation requires an explicit workspace identifier.
   *
   * @param input - Workspace header and raw query parameters.
   *
   * @returns A validated page or stable Problem Details response.
   *
   */
  readonly list: (
    input: ListEnvelopeControllerInput,
  ) => Promise<EnvelopeControllerResponse>;

  /**
   * Searches persisted envelopes for one explicitly scoped workspace.
   *
   * @remarks
   * The endpoint requires workspace identity before invoking persistence.
   *
   * @param input - Workspace header and raw search query parameters.
   *
   * @returns Ranked results or stable Problem Details.
   *
   */
  readonly search: (
    input: GlobalSearchControllerInput,
  ) => Promise<EnvelopeControllerResponse>;

  /**
   * Creates a draft through the compatible create operation.
   *
   * @remarks
   * Missing workspace identity uses the legacy demo-workspace behavior.
   *
   * @param input - Workspace header and parsed JSON result.
   *
   * @returns A validated creation response or stable Problem Details response.
   *
   */
  readonly create: (
    input: CreateEnvelopeControllerInput,
  ) => Promise<EnvelopeControllerResponse>;

  /**
   * Sends a validated draft envelope.
   *
   * @remarks
   * Only a valid draft can transition to awaiting signature.
   *
   * @param input - Workspace and envelope identifiers.
   *
   * @returns The awaiting-signature envelope or a stable problem response.
   *
   */
  readonly send: (
    input: TransitionEnvelopeControllerInput,
  ) => Promise<EnvelopeControllerResponse>;

  /**
   * Cancels a validated cancellable envelope.
   *
   * @remarks
   * The controller returns a stable transition problem for ineligible states.
   *
   * @param input - Workspace and envelope identifiers.
   *
   * @returns The cancelled envelope or a stable problem response.
   *
   */
  readonly cancel: (
    input: TransitionEnvelopeControllerInput,
  ) => Promise<EnvelopeControllerResponse>;
}

/**
 * Creates status-coded application operations behind the HTTP boundary.
 *
 * @remarks
 * The versioned list operation requires tenant scope. The compatible legacy
 * create operation uses the demo workspace when its header is omitted.
 *
 * @param repository - Workspace-scoped envelope persistence port.
 *
 * @param clock - Injectable clock for deterministic application operations.
 *
 * @returns Framework-independent list and create controller operations.
 *
 */
export function createEnvelopeController(
  repository: EnvelopeRepository,
  clock: () => Date = () => new Date(),
): EnvelopeController {
  const createEnvelope = createEnvelopeUseCase(repository, clock);
  const listEnvelopes = listEnvelopesUseCase(repository);
  const searchEnvelopes = searchEnvelopesUseCase(repository);
  const sendEnvelope = sendEnvelopeUseCase(repository, clock);
  const cancelEnvelope = cancelEnvelopeUseCase(repository, clock);

  return {
    list: (input) => handleListRequest(input, listEnvelopes),
    search: (input) => handleGlobalSearchRequest(input, searchEnvelopes),
    create: (input) => handleCreateRequest(input, createEnvelope),
    send: (input) => handleTransitionRequest(input, sendEnvelope),
    cancel: (input) => handleTransitionRequest(input, cancelEnvelope),
  };
}
