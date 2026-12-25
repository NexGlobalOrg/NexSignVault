import {
  createdEnvelopeResponseSchema,
  envelopeCollectionSchema,
  envelopeListItemSchema,
} from "@nexsignvault/validation/envelopes";
import type {
  EnvelopeCollection,
  EnvelopeListItem,
} from "@nexsignvault/validation/envelopes";
import {
  globalSearchResponseSchema,
  type GlobalSearchResponse,
} from "@nexsignvault/validation/search";
import { createZodValidator } from "@nexsignvault/validation/zod";

import {
  createProblemResponse,
  mapPersistenceFailure,
  type EnvelopeControllerResponse,
} from "@/envelopes/application/controllers/controller-response.js";
import {
  validateCreateInput,
  validateGlobalSearchInput,
  validateListInput,
  validateTransitionInput,
} from "@/envelopes/application/controllers/envelope-controller-validation.js";
import type {
  CreateEnvelopeControllerInput,
  GlobalSearchControllerInput,
  ListEnvelopeControllerInput,
  TransitionEnvelopeControllerInput,
} from "@/envelopes/application/controllers/envelope-controller.js";
import { EnvelopeLifecycleError } from "@/envelopes/application/errors/envelope-lifecycle-error.js";
import type { EnvelopeRepository } from "@/envelopes/application/ports/envelope-repository.js";
import type {
  CreateEnvelopeCommand,
  ListEnvelopesCommand,
  SearchEnvelopesCommand,
  TransitionEnvelopeCommand,
} from "@/envelopes/application/use-cases/envelope-use-cases.js";

/**
 * Validates collection items before they leave the controller boundary.
 *
 * @remarks
 * The schema ensures list results conform to the public API shape.
 *
 */
const validateEnvelopeCollection = createZodValidator(envelopeCollectionSchema);
/**
 * Validates ranked search data before it leaves the controller boundary.
 *
 * @remarks
 * Search results use the same canonical envelope record contract as lists.
 *
 */
const validateGlobalSearchResponse = createZodValidator(
  globalSearchResponseSchema,
);
/**
 * Validates legacy creation responses before transport serialization.
 *
 * @remarks
 * The legacy route retains its established response shape.
 *
 */
const validateCreatedEnvelopeResponse = createZodValidator(
  createdEnvelopeResponseSchema,
);
/**
 * Validates lifecycle responses before transport serialization.
 *
 * @remarks
 * Send and cancel return the canonical persisted envelope record shape.
 *
 */
const validateEnvelopeResponse = createZodValidator(envelopeListItemSchema);

/**
 * Executes a validated collection request and validates its response.
 *
 * @remarks
 * Persistence failures retain their explicit API error mapping.
 *
 * @param input - Workspace header and raw URL query parameters.
 *
 * @param listEnvelopes - Workspace-scoped collection use case.
 *
 * @returns A collection response or Problem Details response.
 *
 */
export async function handleListRequest(
  input: ListEnvelopeControllerInput,
  listEnvelopes: (command: ListEnvelopesCommand) => Promise<EnvelopeCollection>,
): Promise<EnvelopeControllerResponse> {
  const validation = validateListInput(input);
  const hasValidCommand = validation.isValid;
  if (!hasValidCommand) return validation.response;
  try {
    const collection = await listEnvelopes(validation.command);
    const collectionResult = validateEnvelopeCollection.validate(collection);
    const isCollectionValid = collectionResult.success;
    if (!isCollectionValid) {
      throw new Error("The mock API created an invalid envelope collection.");
    }
    return {
      status: 200,
      contentType: "application/json",
      body: collectionResult.data,
    };
  } catch (error) {
    return mapPersistenceFailure(error);
  }
}

/**
 * Executes a validated global search and validates its response contract.
 *
 * @remarks
 * Only validated workspace and query values reach the search use case.
 *
 * @param input - Workspace header and raw query parameters.
 *
 * @param searchEnvelopes - Workspace-scoped ranked search use case.
 *
 * @returns Search results or a stable API problem response.
 *
 */
export async function handleGlobalSearchRequest(
  input: GlobalSearchControllerInput,
  searchEnvelopes: (
    command: SearchEnvelopesCommand,
  ) => Promise<GlobalSearchResponse>,
): Promise<EnvelopeControllerResponse> {
  const validation = validateGlobalSearchInput(input);
  const hasValidSearchCommand = validation.isValid;
  if (!hasValidSearchCommand) return validation.response;
  try {
    const searchResponse = await searchEnvelopes(validation.command);
    const responseResult =
      validateGlobalSearchResponse.validate(searchResponse);
    const hasValidSearchResponse = responseResult.success;
    if (!hasValidSearchResponse) {
      throw new Error(
        "The mock API created an invalid global search response.",
      );
    }
    return {
      status: 200,
      contentType: "application/json",
      body: responseResult.data,
    };
  } catch (error) {
    return mapPersistenceFailure(error);
  }
}

/**
 * Creates a validated draft and maps persistence failures.
 *
 * @remarks
 * The response schema is checked before the transport layer serializes it.
 *
 * @param input - Workspace header, parsed body, and JSON parse outcome.
 *
 * @param createEnvelope - Workspace-scoped create use case.
 *
 * @returns A creation response or Problem Details response.
 *
 */
export async function handleCreateRequest(
  input: CreateEnvelopeControllerInput,
  createEnvelope: (
    command: CreateEnvelopeCommand,
  ) => Promise<Awaited<ReturnType<EnvelopeRepository["create"]>>>,
): Promise<EnvelopeControllerResponse> {
  const validation = validateCreateInput(input);
  const hasValidCommand = validation.isValid;
  if (!hasValidCommand) return validation.response;
  try {
    const envelope = await createEnvelope(validation.command);
    const responseBody = {
      id: envelope.id,
      title: envelope.title,
      recipientEmail: envelope.recipientEmail,
      status: envelope.status,
      createdAt: envelope.createdAt,
    };
    const responseResult =
      validateCreatedEnvelopeResponse.validate(responseBody);
    const isResponseValid = responseResult.success;
    if (!isResponseValid) {
      throw new Error("The mock API created an invalid envelope response.");
    }
    return {
      status: 201,
      contentType: "application/json",
      body: responseResult.data,
    };
  } catch (error) {
    return mapPersistenceFailure(error);
  }
}

/**
 * Executes a lifecycle operation and validates its response.
 *
 * @remarks
 * Only validated commands reach the use case, and its result is checked
 * before it leaves the mock HTTP boundary.
 *
 * @param input - Workspace and envelope identifiers.
 *
 * @param transition - Send or cancel application operation.
 *
 * @returns A successful envelope or stable RFC 9457 problem response.
 *
 */
export async function handleTransitionRequest(
  input: TransitionEnvelopeControllerInput,
  transition: (command: TransitionEnvelopeCommand) => Promise<EnvelopeListItem>,
): Promise<EnvelopeControllerResponse> {
  const validation = validateTransitionInput(input);
  const isRequestInvalid = !validation.isValid;
  if (isRequestInvalid) return validation.response;
  try {
    const envelope = await transition(validation.command);
    const result = validateEnvelopeResponse.validate(envelope);
    const isResponseInvalid = !result.success;
    if (isResponseInvalid) {
      throw new Error(
        "The mock API created an invalid envelope lifecycle response.",
      );
    }
    return {
      status: 200,
      contentType: "application/json",
      body: result.data,
    };
  } catch (error) {
    const isLifecycleFailure = error instanceof EnvelopeLifecycleError;
    if (isLifecycleFailure) {
      return createProblemResponse(error.errorCode);
    }
    return mapPersistenceFailure(error);
  }
}
