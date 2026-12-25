import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { DocumentRequestError } from "@/modules/documents/application/document-port.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Presents a normalized document operation failure without server diagnostics.
 *
 * @remarks
 * Unexpected failures are logged and mapped to the generic localized error.
 *
 * @param props - Failure presentation properties.
 *
 * @param props.error - Failure returned by a document query or mutation.
 *
 * @returns A localized error message.
 *
 */
export function DocumentError({
  error,
}: {
  /**
   * Error returned by an operation.
   *
   * @remarks
   * The normalized code is preferred over raw server text.
   *
   */
  readonly error: unknown;
}) {
  const { translateErrorCode } = useNexSignVaultTranslation();
  const isDocumentError = error instanceof DocumentRequestError;
  if (!isDocumentError) {
    console.error("Unexpected document operation failure.", error);
  }
  const code = isDocumentError
    ? error.failure.errorCode
    : frontendErrorCodes.unknownError;
  return <p role="alert">{translateErrorCode(code)}</p>;
}
