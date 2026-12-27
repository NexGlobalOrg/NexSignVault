import { z } from "zod";

import { EnvelopeIdentifierPattern, ErrorCodes } from "@nexsignvault/contracts";
import {
  createEnvelopeRequestSchema,
  listEnvelopesQuerySchema,
} from "@nexsignvault/validation/envelopes";
import { globalSearchQuerySchema } from "@nexsignvault/validation/search";
import { workspaceIdSchema } from "@nexsignvault/validation/workspace";
import { createZodValidator } from "@nexsignvault/validation/zod";

import { createProblemResponse } from "@/envelopes/application/controllers/controller-response.js";
import type {
  ControllerValidationResult,
  CreateEnvelopeControllerInput,
  GlobalSearchControllerInput,
  ListEnvelopeControllerInput,
  TransitionEnvelopeControllerInput,
} from "@/envelopes/application/controllers/envelope-controller.js";
import type {
  CreateEnvelopeCommand,
  ListEnvelopesCommand,
  SearchEnvelopesCommand,
  TransitionEnvelopeCommand,
} from "@/envelopes/application/use-cases/envelope-use-cases.js";
import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";

/**
 * Validates raw collection query parameters.
 *
 * @remarks
 * Defaults and constraints are owned by the shared contract package.
 *
 */
const validateListEnvelopesQuery = createZodValidator(listEnvelopesQuerySchema);
/**
 * Validates raw global-search query parameters.
 *
 * @remarks
 * Shared validation applies the minimum query length and bounded result limit.
 *
 */
const validateGlobalSearchQuery = createZodValidator(globalSearchQuerySchema);
/**
 * Validates raw draft-creation request data.
 *
 * @remarks
 * The schema rejects unknown properties before values reach persistence.
 *
 */
const validateCreateEnvelopeRequest = createZodValidator(
  createEnvelopeRequestSchema,
);
/**
 * Validates the workspace identity used by all scoped operations.
 *
 * @remarks
 * Missing or malformed workspace IDs become authorization problem responses.
 *
 */
const validateWorkspaceId = createZodValidator(workspaceIdSchema);
/**
 * Validates stable envelope identifiers used by lifecycle operations.
 *
 * @remarks
 * The regular expression matches the canonical contract identifier pattern.
 *
 */
const validateEnvelopeId = createZodValidator(
  z.string().regex(EnvelopeIdentifierPattern),
);

/**
 * Validates workspace and query input for the collection endpoint.
 *
 * @remarks
 * A failure is represented as a problem response and never reaches persistence.
 *
 * @param input - Workspace header and raw URL query parameters.
 *
 * @returns A normalized list command or its validation response.
 *
 */
export function validateListInput(
  input: ListEnvelopeControllerInput,
): ControllerValidationResult<ListEnvelopesCommand> {
  const workspaceResult = validateWorkspaceId.validate(input.workspaceId);
  const isWorkspaceValid = workspaceResult.success;
  if (!isWorkspaceValid) {
    return {
      isValid: false,
      response: createProblemResponse(ErrorCodes.WorkspaceAccessDenied),
    };
  }
  const queryResult = validateListEnvelopesQuery.validate(input.query);
  const isQueryValid = queryResult.success;
  if (!isQueryValid) {
    return {
      isValid: false,
      response: createProblemResponse(
        ErrorCodes.ValidationFailed,
        queryResult.issues,
      ),
    };
  }
  return {
    isValid: true,
    command: {
      workspaceId: workspaceResult.data,
      query: queryResult.data,
    },
  };
}

/**
 * Validates workspace and query input for global search.
 *
 * @remarks
 * Invalid input returns stable problems before the search use case runs.
 *
 * @param input - Workspace header and untrusted search parameters.
 *
 * @returns A normalized search command or its validation response.
 *
 */
export function validateGlobalSearchInput(
  input: GlobalSearchControllerInput,
): ControllerValidationResult<SearchEnvelopesCommand> {
  const workspaceResult = validateWorkspaceId.validate(input.workspaceId);
  const hasValidWorkspace = workspaceResult.success;
  if (!hasValidWorkspace) {
    return {
      isValid: false,
      response: createProblemResponse(ErrorCodes.WorkspaceAccessDenied),
    };
  }
  const queryResult = validateGlobalSearchQuery.validate(input.query);
  const hasValidQuery = queryResult.success;
  if (!hasValidQuery) {
    return {
      isValid: false,
      response: createProblemResponse(
        ErrorCodes.ValidationFailed,
        queryResult.issues,
      ),
    };
  }
  return {
    isValid: true,
    command: {
      workspaceId: workspaceResult.data,
      query: queryResult.data,
    },
  };
}

/**
 * Validates raw creation data and applies legacy demo-workspace scope.
 *
 * @remarks
 * The returned command is safe to pass to the draft-creation use case.
 *
 * @param input - Workspace header, parsed body, and JSON parse outcome.
 *
 * @returns A validated command or its problem response.
 *
 */
export function validateCreateInput(
  input: CreateEnvelopeControllerInput,
): ControllerValidationResult<CreateEnvelopeCommand> {
  const isJsonValid = input.isJsonValid;
  if (!isJsonValid) {
    return {
      isValid: false,
      response: createProblemResponse(ErrorCodes.InvalidJson),
    };
  }
  const bodyResult = validateCreateEnvelopeRequest.validate(input.body);
  const isBodyValid = bodyResult.success;
  if (!isBodyValid) {
    return {
      isValid: false,
      response: createProblemResponse(
        ErrorCodes.ValidationFailed,
        bodyResult.issues,
      ),
    };
  }
  const workspaceId =
    input.workspaceId ?? mockEnvelopeConstants.demoWorkspaceId;
  const workspaceResult = validateWorkspaceId.validate(workspaceId);
  const isWorkspaceValid = workspaceResult.success;
  if (!isWorkspaceValid) {
    return {
      isValid: false,
      response: createProblemResponse(ErrorCodes.WorkspaceAccessDenied),
    };
  }
  return {
    isValid: true,
    command: {
      workspaceId: workspaceResult.data,
      request: bodyResult.data,
    },
  };
}

/**
 * Validates workspace and envelope identifiers for lifecycle operations.
 *
 * @remarks
 * Invalid values produce stable problems before repository access.
 *
 * @param input - Workspace and envelope path data.
 *
 * @returns A normalized lifecycle command or a problem response.
 *
 */
export function validateTransitionInput(
  input: TransitionEnvelopeControllerInput,
): ControllerValidationResult<TransitionEnvelopeCommand> {
  const workspaceResult = validateWorkspaceId.validate(input.workspaceId);
  const isWorkspaceInvalid = !workspaceResult.success;
  if (isWorkspaceInvalid) {
    return {
      isValid: false,
      response: createProblemResponse(ErrorCodes.WorkspaceAccessDenied),
    };
  }
  const envelopeResult = validateEnvelopeId.validate(input.envelopeId);
  const isEnvelopeIdInvalid = !envelopeResult.success;
  if (isEnvelopeIdInvalid) {
    return {
      isValid: false,
      response: createProblemResponse(
        ErrorCodes.ValidationFailed,
        envelopeResult.issues.map(() => ({
          field: "envelopeId",
          errorCode: ErrorCodes.InvalidValue,
        })),
      ),
    };
  }
  return {
    isValid: true,
    command: {
      workspaceId: workspaceResult.data,
      envelopeId: envelopeResult.data,
    },
  };
}
