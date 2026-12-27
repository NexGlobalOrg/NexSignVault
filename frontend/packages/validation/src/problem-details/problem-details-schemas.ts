import { z } from "zod";

import { ErrorCodes } from "@nexsignvault/contracts";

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
 * Represents validated Problem Details returned by an API.
 *
 * @remarks
 * The schema is shared by every HTTP adapter and mock controller.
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
