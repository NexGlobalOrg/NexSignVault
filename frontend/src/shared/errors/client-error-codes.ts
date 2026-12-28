import type { ErrorCode } from "@nexsignvault/contracts";

/**
 * Defines error codes produced by the web client.
 *
 * @remarks
 * These complement the API contract's error codes for translation and display.
 *
 */
export const frontendErrorCodes = {
  networkError: "NETWORK_ERROR",
  requestTimeout: "REQUEST_TIMEOUT",
  invalidApiResponse: "INVALID_API_RESPONSE",
  unknownError: "UNKNOWN_ERROR",
} as const;

/**
 * Represents an error code emitted by the web client.
 *
 * @remarks
 * The union is derived from the frontend error-code values.
 *
 */
type FrontendErrorCode =
  (typeof frontendErrorCodes)[keyof typeof frontendErrorCodes];

/**
 * Represents an API-contract or frontend error code.
 *
 * @remarks
 * Error translation accepts both categories through this union.
 *
 */
export type ApiErrorCode = ErrorCode | FrontendErrorCode;
