import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import { supportedLocales } from "@/config/supported-locales.js";
import {
  nexSignVaultResources,
  type NexSignVaultLanguage,
  type NexSignVaultTranslationKey,
  type NexSignVaultTranslationParameters,
} from "@/i18n/resources.js";

/**
 * Local-storage key for the user's language preference.
 *
 * @remarks
 * The preference is read at initialization and updated on language changes.
 *
 */
const LANGUAGE_PREFERENCE_KEY = "nexsignvault.locale";
/**
 * Former preference key retained only to migrate existing browser settings.
 *
 * @remarks
 * It is removed only after a supported value is saved under the new key.
 *
 */
const LEGACY_LANGUAGE_PREFERENCE_KEY = "nexdoc.locale";
/**
 * Language used when no supported preference or configured locale is found.
 *
 * @remarks
 * This application default is distinct from i18next's fallback language.
 *
 */
const DEFAULT_LANGUAGE = supportedLocales.brazilianPortuguese;
/**
 * Locale values recognized by the application language selector.
 *
 * @remarks
 * These values are derived from the shared configuration locale list.
 *
 */
const SUPPORTED_LANGUAGES = Object.values(supportedLocales);

/**
 * Matches a string against supported application languages.
 *
 * @remarks
 * Matching is exact and does not normalize locale identifiers.
 *
 * @param value - Language identifier to check.
 *
 * @returns The matching language, or undefined when unsupported.
 *
 */
function getSupportedLanguage(value: string): NexSignVaultLanguage | undefined {
  return SUPPORTED_LANGUAGES.find((language) => language === value);
}

/**
 * Reads a supported language preference from browser storage.
 *
 * @remarks
 * Missing and unsupported stored values are treated alike; storage access can
 * throw when the browser denies it.
 *
 * @returns The stored supported language, or null.
 *
 */
export function getStoredLanguage(): NexSignVaultLanguage | null {
  const storedLanguage = window.localStorage.getItem(LANGUAGE_PREFERENCE_KEY);
  const supportedStoredLanguage =
    storedLanguage === null ? undefined : getSupportedLanguage(storedLanguage);
  const hasSupportedStoredLanguage = supportedStoredLanguage !== undefined;

  if (hasSupportedStoredLanguage) {
    return supportedStoredLanguage;
  }

  const legacyLanguage = window.localStorage.getItem(
    LEGACY_LANGUAGE_PREFERENCE_KEY,
  );
  const supportedLegacyLanguage =
    legacyLanguage === null ? undefined : getSupportedLanguage(legacyLanguage);
  const hasSupportedLegacyLanguage = supportedLegacyLanguage !== undefined;

  if (!hasSupportedLegacyLanguage) {
    return null;
  }

  window.localStorage.setItem(LANGUAGE_PREFERENCE_KEY, supportedLegacyLanguage);
  window.localStorage.removeItem(LEGACY_LANGUAGE_PREFERENCE_KEY);
  return supportedLegacyLanguage;
}

/**
 * Chooses the language used to initialize translations.
 *
 * @remarks
 * A supported stored preference takes precedence over the configured locale,
 * followed by the application default.
 *
 * @returns Resolved application language used for startup translations.
 *
 */
function getInitialLanguage(): NexSignVaultLanguage {
  let storedLanguage: NexSignVaultLanguage | null = null;
  try {
    storedLanguage = getStoredLanguage();
  } catch {
    storedLanguage = null;
  }
  if (storedLanguage !== null) {
    return storedLanguage;
  }

  const environment = import.meta.env as Readonly<Record<string, unknown>>;
  const configuredLocale = environment["VITE_APP_LOCALE"];
  const isConfiguredLocale = typeof configuredLocale === "string";

  if (!isConfiguredLocale) {
    return DEFAULT_LANGUAGE;
  }

  return getSupportedLanguage(configuredLocale) ?? DEFAULT_LANGUAGE;
}

/**
 * Persists a supported language change in the document and browser storage.
 *
 * @remarks
 * Unsupported identifiers are ignored. Storage errors can propagate after
 * the document language has already been updated.
 *
 * @param language - Language identifier emitted by i18next.
 *
 * @returns No value; supported languages update the document and storage.
 *
 */
function persistLanguage(language: string): void {
  const supportedLanguage = getSupportedLanguage(language);
  const isLanguageUnsupported = supportedLanguage === undefined;

  if (isLanguageUnsupported) {
    return;
  }

  document.documentElement.lang = supportedLanguage;
  window.localStorage.setItem(LANGUAGE_PREFERENCE_KEY, supportedLanguage);
}

/**
 * Locale selected before asynchronous translation initialization.
 *
 * @remarks
 * Bootstrap feedback and i18next must use the same stored or configured
 * preference even while initialization is pending.
 *
 */
const initialLanguage = getInitialLanguage();

/**
 * Localized startup feedback available before i18next is ready.
 *
 * @remarks
 * These strings come from the canonical resources for the initial language.
 *
 */
export const startupMessages = {
  retry: nexSignVaultResources[initialLanguage].common.actions.retry,
  stages: nexSignVaultResources[initialLanguage].common.app.startupStages,
  starting: nexSignVaultResources[initialLanguage].common.app.starting,
  startupError: nexSignVaultResources[initialLanguage].common.app.startupError,
};

/**
 * Starts initialization of the shared i18next instance.
 *
 * @remarks
 * The promise resolves when the configured resources and initial language are
 * ready; initialization failures can reject it.
 *
 */
export const i18nReady = i18next.use(initReactI18next).init({
  fallbackLng: "en",
  defaultNS: "common",
  ns: Object.keys(nexSignVaultResources.en),
  interpolation: {
    escapeValue: false,
  },
  lng: initialLanguage,
  resources: nexSignVaultResources,
});

i18next.on("languageChanged", persistLanguage);

/**
 * Reads the current supported application language.
 *
 * @remarks
 * An unsupported i18next language is represented by the application default.
 *
 * @returns The current supported language or the default.
 *
 */
export function getCurrentNexSignVaultLanguage(): NexSignVaultLanguage {
  return getSupportedLanguage(i18next.language) ?? DEFAULT_LANGUAGE;
}

/**
 * Requests a change to the shared translation language.
 *
 * @remarks
 * Language-change listeners update the document and stored preference.
 * Errors from i18next can reject the returned promise.
 *
 * @param language - Supported language to select.
 *
 * @returns A promise that resolves after the change completes.
 *
 */
export async function changeNexSignVaultLanguage(
  language: NexSignVaultLanguage,
): Promise<void> {
  await i18next.changeLanguage(language);
}

/**
 * Translates a namespaced application key.
 *
 * @remarks
 * The key itself is used as the default value when no translation is found.
 *
 * @param key - Namespaced translation key.
 *
 * @param params - Optional interpolation and translation parameters.
 *
 * @returns The translated text or the key fallback.
 *
 */
export function translateNexSignVault(
  key: NexSignVaultTranslationKey,
  params?: NexSignVaultTranslationParameters,
): string {
  return i18next.t(key, { defaultValue: key, ...params });
}
