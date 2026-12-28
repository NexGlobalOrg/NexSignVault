import { ErrorCodes } from "@nexsignvault/contracts";

import type { ValidationResult } from "@/contracts/validation-result.js";

/**
 * Parses JSON text into a provider-neutral validation result.
 *
 * @remarks
 *
 * JSON syntax failures become an `InvalidJson` issue at the root field `$`;
 * errors other than `SyntaxError` are rethrown.
 *
 * @param input - JSON text to parse.
 *
 * @returns A success result containing the parsed value or a failure result.
 *
 * @throws {Error} - When a non-syntax error is raised while parsing.
 *
 * @example
 *
 * const result = parseJson('{"enabled":true}');
 */
export function parseJson(input: string): ValidationResult<unknown> {
  let data: unknown;

  try {
    data = JSON.parse(input);
  } catch (error) {
    const isSyntaxError = error instanceof SyntaxError;
    if (isSyntaxError) {
      return {
        success: false,
        issues: [
          {
            field: "$",
            errorCode: ErrorCodes.InvalidJson,
          },
        ],
      };
    }

    throw error;
  }

  return {
    success: true,
    data,
  };
}
