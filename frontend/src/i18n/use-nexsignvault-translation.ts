import { useTranslation } from "react-i18next";

import { ErrorCodes } from "@nexsignvault/contracts";

import {
  changeNexSignVaultLanguage,
  getCurrentNexSignVaultLanguage,
  translateNexSignVault,
} from "@/i18n/engine.js";
import type {
  NexSignVaultLanguage,
  NexSignVaultNamespace,
  NexSignVaultTranslationKey,
  NexSignVaultTranslationParameters,
} from "@/i18n/resources.js";
import {
  frontendErrorCodes,
  type ApiErrorCode,
} from "@/shared/errors/client-error-codes.js";

export type { NexSignVaultTranslationKey } from "@/i18n/resources.js";
/**
 * Describes a function that translates an application key.
 *
 * @remarks
 * Optional named values supply translation parameters.
 *
 */
export type NexSignVaultTranslate = (
  key: NexSignVaultTranslationKey,
  params?: NexSignVaultTranslationParameters,
) => string;
/**
 * Describes a function that translates an API error code.
 *
 * @remarks
 * Optional parameters can supply values used by the error message.
 *
 */
export type NexSignVaultErrorTranslator = (
  errorCode: string,
  params?: NexSignVaultTranslationParameters,
) => string;

/**
 * Collects known API and frontend error codes.
 *
 * @remarks
 * Unknown codes are mapped to the frontend fallback before translation.
 *
 */
const API_ERROR_CODES: readonly ApiErrorCode[] = [
  ...Object.values(ErrorCodes),
  ...Object.values(frontendErrorCodes),
];

/**
 * Resolves a string to a known error code.
 *
 * @remarks
 * Unrecognized values use the frontend unknown-error code.
 *
 * @param value - Error code received by the client.
 *
 * @returns The matching code or the unknown-error fallback.
 *
 */
function getApiErrorCode(value: string): ApiErrorCode {
  return (
    API_ERROR_CODES.find((errorCode) => errorCode === value) ??
    frontendErrorCodes.unknownError
  );
}

/**
 * Provides translation helpers and language state to a React component.
 *
 * @remarks
 * The react-i18next subscription causes consumers to update on language changes.
 *
 * @returns Translation functions, the current language, and its change function.
 *
 */
export function useNexSignVaultTranslation(): {
  /**
   * Translates a namespaced application key.
   *
   * @remarks
   * Missing translations use the key fallback from the shared engine.
   *
   */
  readonly t: NexSignVaultTranslate;
  /**
   * Translates a known error code or the unknown-error fallback.
   *
   * @remarks
   * The error namespace supplies the resulting message.
   *
   */
  readonly translateErrorCode: NexSignVaultErrorTranslator;
  /**
   * Exposes the current supported language.
   *
   * @remarks
   * Unsupported engine languages are represented by the application default.
   *
   */
  readonly language: NexSignVaultLanguage;
  /**
   * Changes the shared translation language.
   *
   * @remarks
   * The returned promise reflects completion of the language change.
   *
   */
  readonly changeLanguage: typeof changeNexSignVaultLanguage;
} {
  useTranslation<NexSignVaultNamespace>();
  /**
   * Translates a key using the shared i18next instance.
   *
   * @remarks
   * Delegates interpolation and missing-key behavior to the engine.
   *
   * @param key - Namespaced translation key.
   *
   * @param params - Optional translation parameters.
   *
   * @returns The translated text or key fallback.
   *
   */
  const t: NexSignVaultTranslate = (key, params) =>
    translateNexSignVault(key, params);
  /**
   * Translates an error code using the error namespace.
   *
   * @remarks
   * Unknown codes are replaced with the frontend fallback.
   *
   * @param errorCode - Error code to translate.
   *
   * @param params - Optional translation parameters.
   *
   * @returns The translated error text or key fallback.
   *
   */
  const translateErrorCode: NexSignVaultErrorTranslator = (
    errorCode,
    params,
  ) => {
    const knownErrorCode = getApiErrorCode(errorCode);
    const translationKey: NexSignVaultTranslationKey = `errors:${knownErrorCode}`;

    return translateNexSignVault(translationKey, params);
  };

  return {
    t,
    translateErrorCode,
    language: getCurrentNexSignVaultLanguage(),
    changeLanguage: changeNexSignVaultLanguage,
  };
}
