import type { NexSignVaultErrorTranslator } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Resolves a form field error for display.
 *
 * @remarks
 * Server messages are already translated; client error codes use the supplied
 * translator.
 *
 * @param message - Error message or client error code.
 *
 * @param type - Form error type.
 *
 * @param translateErrorCode - Error-code translator.
 *
 * @returns The text to display, or empty text when no message exists.
 *
 */
export function displayFieldError(
  message: string | undefined,
  type: string | undefined,
  translateErrorCode: NexSignVaultErrorTranslator,
): string {
  const isMessageMissing = message === undefined;
  if (isMessageMissing) {
    return "";
  }
  const isServerError = type === "server";
  return isServerError ? message : translateErrorCode(message);
}
