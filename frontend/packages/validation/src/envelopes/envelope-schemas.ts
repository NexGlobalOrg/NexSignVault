import { z } from "zod";

import {
  EnvelopeConstraints,
  EnvelopeIdentifierPattern,
  envelopeListConstraints,
  envelopeStatuses,
  ErrorCodes,
} from "@nexsignvault/contracts";

/**
 * Accepted status values for filtering the envelope collection.
 *
 * @remarks
 * Aggregate values are valid only as the sole selected status.
 *
 */
const listStatusValues = [
  "all",
  "in_progress",
  envelopeStatuses.awaitingSignature,
  envelopeStatuses.cancelled,
  envelopeStatuses.completed,
  envelopeStatuses.draft,
  envelopeStatuses.expired,
  envelopeStatuses.expiringSoon,
  envelopeStatuses.inReview,
] as const;

/**
 * Determines whether one normalized status selection has unambiguous meaning.
 *
 * @remarks
 * Duplicate values are rejected, and aggregate filters cannot be combined with
 * individual lifecycle statuses.
 *
 * @param statuses - Status values supplied through repeated query parameters.
 *
 * @returns Whether values are unique and aggregate values are selected alone.
 *
 */
function isValidStatusSelection(
  statuses: readonly (typeof listStatusValues)[number][],
): boolean {
  const hasDuplicates = new Set(statuses).size !== statuses.length;
  const hasExclusiveAggregate =
    statuses.includes("all") || statuses.includes("in_progress");
  const hasUniqueStatuses = !hasDuplicates;
  const hasValidAggregateSelection =
    !hasExclusiveAggregate || statuses.length === 1;

  return hasUniqueStatuses && hasValidAggregateSelection;
}

/**
 * Selects an error code for a missing or non-string field.
 *
 * @remarks
 * Only undefined is considered missing; other invalid input uses invalid value.
 *
 * @param input - Value rejected by the string schema.
 *
 * @returns The required-field or invalid-value error code.
 *
 */
function getMissingOrInvalidTypeErrorCode(input: unknown): string {
  const isInputMissing = input === undefined;

  if (isInputMissing) {
    return ErrorCodes.RequiredField;
  }

  return ErrorCodes.InvalidValue;
}

/**
 * Selects an error code for a title below the minimum length.
 *
 * @remarks
 * Empty or whitespace-only titles use the required-field code.
 *
 * @param input - Value rejected by the minimum-length check.
 *
 * @returns The required-field or minimum-length error code.
 *
 */
function getTitleMinimumErrorCode(input: unknown): string {
  const isTitleEmpty = typeof input === "string" && input.trim().length === 0;

  if (isTitleEmpty) {
    return ErrorCodes.RequiredField;
  }

  return ErrorCodes.MinLength;
}

/**
 * Validates and normalizes a create-envelope request.
 *
 * @remarks
 * Title and recipient email are trimmed; unknown fields are rejected.
 *
 */
export const createEnvelopeRequestSchema = z.strictObject({
  title: z
    .string({
      error: (issue) => getMissingOrInvalidTypeErrorCode(issue.input),
    })
    .trim()
    .min(EnvelopeConstraints.MinimumTitleLength, {
      error: (issue) => getTitleMinimumErrorCode(issue.input),
    })
    .max(EnvelopeConstraints.MaximumTitleLength, {
      error: ErrorCodes.MaxLength,
    }),
  recipientEmail: z
    .string({
      error: (issue) => getMissingOrInvalidTypeErrorCode(issue.input),
    })
    .trim()
    .min(EnvelopeConstraints.MinimumRequiredTextLength, {
      error: ErrorCodes.RequiredField,
    })
    .pipe(
      z
        .email({ error: ErrorCodes.InvalidEmail })
        .max(EnvelopeConstraints.MaximumRecipientEmailLength, {
          error: ErrorCodes.MaxLength,
        }),
    ),
});

/**
 * Validates a created envelope returned by the compatible create operation.
 *
 * @remarks
 * The legacy create response retains its draft status and creation timestamp.
 *
 */
export const createdEnvelopeResponseSchema = z.strictObject({
  id: z.string().regex(EnvelopeIdentifierPattern),
  title: z.string(),
  recipientEmail: z.email(),
  status: z.literal(envelopeStatuses.draft),
  createdAt: z.iso.datetime(),
});

/**
 * Validates a persisted envelope returned by the versioned list operation.
 *
 * @remarks
 * Status values are stable business identifiers and timestamps are ISO dates.
 *
 */
export const envelopeListItemSchema = z.strictObject({
  id: z.string().regex(EnvelopeIdentifierPattern),
  title: z
    .string()
    .min(EnvelopeConstraints.MinimumRequiredTextLength)
    .max(EnvelopeConstraints.MaximumTitleLength),
  recipientEmail: z
    .email()
    .max(EnvelopeConstraints.MaximumRecipientEmailLength),
  status: z.enum(envelopeStatuses),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/**
 * Validates the paginated envelope collection and workspace-wide summary.
 *
 * @remarks
 * The summary remains independent of the current search and status filters.
 *
 */
export const envelopeCollectionSchema = z.strictObject({
  items: z.array(envelopeListItemSchema),
  page: z.number().int().min(envelopeListConstraints.minimumPage),
  pageSize: z.number().int().min(envelopeListConstraints.minimumPage),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  summary: z.strictObject({
    total: z.number().int().min(0),
    inProgress: z.number().int().min(0),
    completed: z.number().int().min(0),
    draft: z.number().int().min(0),
  }),
});

/**
 * Validates normalized list query values from the HTTP boundary.
 *
 * @remarks
 * Defaults match OpenAPI; only current product filters and stable sort fields
 * are accepted.
 *
 */
export const listEnvelopesQuerySchema = z.strictObject({
  search: z
    .string()
    .trim()
    .max(envelopeListConstraints.maximumSearchLength)
    .optional(),
  status: z
    .union([
      z.enum(listStatusValues),
      z
        .array(z.enum(listStatusValues))
        .min(1)
        .max(Object.values(envelopeStatuses).length),
    ])
    .transform((value) => {
      const hasMultipleStatuses = Array.isArray(value);

      return hasMultipleStatuses ? value : [value];
    })
    .refine(isValidStatusSelection, {
      error:
        "Status values must be unique; aggregate status filters must be selected alone.",
    })
    .default(["all"]),
  page: z.coerce
    .number()
    .int()
    .min(envelopeListConstraints.minimumPage)
    .max(envelopeListConstraints.maximumPage)
    .default(envelopeListConstraints.defaultPage),
  pageSize: z.coerce
    .number()
    .int()
    .min(envelopeListConstraints.minimumPage)
    .max(envelopeListConstraints.maximumPageSize)
    .default(envelopeListConstraints.defaultPageSize),
  sortBy: z.enum(["updatedAt", "title"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

/**
 * Validates a workspace identifier from the required HTTP header.
 *
 * @remarks
 * Whitespace-only and overlong workspace identifiers are rejected.
 *
 */
export const workspaceIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(envelopeListConstraints.maximumWorkspaceIdLength)
  .regex(/\S/);

/**
 * Validates RFC 9457 Problem Details returned by API operations.
 *
 * @remarks
 * Field errors use stable shared error codes and reject unknown properties.
 *
 */
export const problemDetailsSchema = z.strictObject({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  errorCode: z.enum(ErrorCodes),
  detail: z.string().optional(),
  instance: z.string().optional(),
  traceId: z.string().optional(),
  errors: z
    .array(
      z.strictObject({
        field: z.string().min(1),
        errorCode: z.enum(ErrorCodes),
        params: z
          .record(z.string(), z.union([z.string(), z.number()]))
          .optional(),
      }),
    )
    .optional(),
});

/**
 * Validates Problem Details while allowing forward-compatible server codes.
 *
 * @remarks
 * The web client uses this at its HTTP boundary to map unknown codes safely.
 *
 */
export const clientProblemDetailsSchema = z.strictObject({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  errorCode: z.string().min(1),
  detail: z.string().optional(),
  instance: z.string().optional(),
  traceId: z.string().optional(),
  errors: z
    .array(
      z.strictObject({
        field: z.string().min(1),
        errorCode: z.string().min(1),
        params: z
          .record(z.string(), z.union([z.string(), z.number()]))
          .optional(),
      }),
    )
    .optional(),
});

/**
 * Represents validated create-envelope request data.
 *
 * @remarks
 * Text values have passed trimming and contract validation.
 *
 */
export type CreateEnvelopeRequest = z.output<
  typeof createEnvelopeRequestSchema
>;

/**
 * Represents the existing create-envelope response.
 *
 * @remarks
 * Its shape remains compatible with the original API operation.
 *
 */
export type CreatedEnvelopeResponse = z.output<
  typeof createdEnvelopeResponseSchema
>;

/**
 * Represents one validated envelope in a list response.
 *
 * @remarks
 * Values use stable API status identifiers and ISO timestamps.
 *
 */
export type EnvelopeListItem = z.output<typeof envelopeListItemSchema>;

/**
 * Represents the validated paginated list response.
 *
 * @remarks
 * The summary contains workspace-wide status counts.
 *
 */
export type EnvelopeCollection = z.output<typeof envelopeCollectionSchema>;

/**
 * Represents normalized list query parameters.
 *
 * @remarks
 * Numeric parameters and omitted defaults are parsed before application use.
 *
 */
export type ListEnvelopesQuery = z.output<typeof listEnvelopesQuerySchema>;

/**
 * Represents validated Problem Details returned by an API.
 *
 * @remarks
 * The schema is shared by create and list HTTP adapters.
 *
 */
export type ProblemDetails = z.output<typeof problemDetailsSchema>;

/**
 * Represents parsed Problem Details that may contain future error codes.
 *
 * @remarks
 * Consumers must normalize codes before presenting or acting on them.
 *
 */
export type ClientProblemDetails = z.output<typeof clientProblemDetailsSchema>;
