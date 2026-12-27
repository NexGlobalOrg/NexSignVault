import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";

import {
  getCurrentNexSignVaultLanguage,
  getStoredLanguage,
} from "@/i18n/engine.js";
import { nexSignVaultResources } from "@/i18n/resources.js";
import {
  changeNexSignVaultLanguage,
  i18nReady,
  translateNexSignVault,
} from "@/i18n.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Locale selected while verifying translated resources.
 *
 * @remarks
 * Tests restore this locale after exercising language switching.
 *
 */
const PORTUGUESE_LANGUAGE = "pt-BR";
/**
 * Browser storage key used for the selected NexSignVault locale.
 *
 * @remarks
 * Each test clears this preference to avoid order-dependent state.
 *
 */
const LANGUAGE_STORAGE_KEY = "nexsignvault.locale";
/**
 * Former browser storage key migrated to the current NexSignVault key.
 *
 * @remarks
 * Tests ensure a supported legacy preference is retained during migration.
 *
 */
const LEGACY_LANGUAGE_STORAGE_KEY = "nexdoc.locale";

/**
 * Narrows unknown input to a non-array record.
 *
 * @remarks
 * Translation resources are traversed only when their value is object-shaped.
 *
 * @param value - Value to inspect.
 *
 * @returns Whether the value is a non-null, non-array object.
 *
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  const isObject = typeof value === "object";
  const hasValue = value !== null;
  const isNotArray = !Array.isArray(value);
  return isObject && hasValue && isNotArray;
}

/**
 * Collects dot-separated paths for string leaves in a nested resource.
 *
 * @remarks
 * Non-string values that are not records contribute no paths.
 *
 * @param value - Resource subtree to traverse.
 *
 * @param prefix - Path prefix accumulated from parent keys.
 *
 * @returns Sorted-independent paths for every string leaf.
 *
 */
function getLeafPaths(value: unknown, prefix = ""): string[] {
  const isString = typeof value === "string";
  if (isString) {
    return [prefix];
  }

  const isRecordValue = isRecord(value);
  if (!isRecordValue) {
    return [];
  }

  return Object.entries(value).flatMap(([key, child]) => {
    const hasPrefix = prefix.length > 0;
    const childPrefix = hasPrefix ? `${prefix}.${key}` : key;
    return getLeafPaths(child, childPrefix);
  });
}

/**
 * Extracts interpolation variable names from a translated message.
 *
 * @remarks
 * Variables use the `{{name}}` format and are returned in sorted order.
 *
 * @param message - Translation string to inspect.
 *
 * @returns Sorted interpolation variable names.
 *
 */
function getInterpolationVariables(message: string): string[] {
  return Array.from(message.matchAll(/{{\s*([^}\s]+)\s*}}/g))
    .flatMap((match) => {
      const variable = match[1];
      const isVariableMissing = variable === undefined;
      return isVariableMissing ? [] : [variable];
    })
    .sort();
}

describe("NexSignVault translations", () => {
  beforeEach(async () => {
    await i18nReady;
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_LANGUAGE_STORAGE_KEY);
    await changeNexSignVaultLanguage(PORTUGUESE_LANGUAGE);
  });

  afterEach(async () => {
    await changeNexSignVaultLanguage(PORTUGUESE_LANGUAGE);
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_LANGUAGE_STORAGE_KEY);
  });

  it("keeps translation namespaces and keys aligned across locales", () => {
    expect(getLeafPaths(nexSignVaultResources[PORTUGUESE_LANGUAGE])).toEqual(
      getLeafPaths(nexSignVaultResources.en),
    );
  });

  it("translates every stable API and client error code in each locale", () => {
    const errorCodes = [
      ...Object.values(ErrorCodes),
      ...Object.values(frontendErrorCodes),
    ].sort();
    const englishErrors = nexSignVaultResources.en.errors;
    const portugueseErrors = nexSignVaultResources[PORTUGUESE_LANGUAGE].errors;

    expect(Object.keys(englishErrors).sort()).toEqual(errorCodes);
    expect(Object.keys(portugueseErrors).sort()).toEqual(errorCodes);

    for (const errorCode of errorCodes) {
      expect(getInterpolationVariables(englishErrors[errorCode])).toEqual(
        getInterpolationVariables(portugueseErrors[errorCode]),
      );
    }
  });

  it("persists language changes and translates interpolation parameters", async () => {
    await changeNexSignVaultLanguage("en");

    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(translateNexSignVault("errors:MIN_LENGTH", { min: 3 })).toBe(
      "Enter at least 3 characters.",
    );
  });

  it("reports the active supported application locale", () => {
    expect(getCurrentNexSignVaultLanguage()).toBe(PORTUGUESE_LANGUAGE);
  });
});

describe("NexSignVault locale preference migration", () => {
  beforeEach(async () => {
    await i18nReady;
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_LANGUAGE_STORAGE_KEY);
  });

  afterEach(() => {
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_LANGUAGE_STORAGE_KEY);
  });

  it("migrates a supported preference from the previous key", () => {
    localStorage.setItem(LEGACY_LANGUAGE_STORAGE_KEY, "en");

    expect(getStoredLanguage()).toBe("en");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
    expect(localStorage.getItem(LEGACY_LANGUAGE_STORAGE_KEY)).toBeNull();
  });

  it("keeps the current preference ahead of a previous preference", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, PORTUGUESE_LANGUAGE);
    localStorage.setItem(LEGACY_LANGUAGE_STORAGE_KEY, "en");

    expect(getStoredLanguage()).toBe(PORTUGUESE_LANGUAGE);
    expect(localStorage.getItem(LEGACY_LANGUAGE_STORAGE_KEY)).toBe("en");
  });

  it("ignores unsupported current and legacy locale preferences", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "fr");
    localStorage.setItem(LEGACY_LANGUAGE_STORAGE_KEY, "de");

    expect(getStoredLanguage()).toBeNull();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("fr");
    expect(localStorage.getItem(LEGACY_LANGUAGE_STORAGE_KEY)).toBe("de");
  });

  it.each(["en", PORTUGUESE_LANGUAGE] as const)(
    "selects synchronous startup messages for the stored %s locale",
    async (language) => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      vi.resetModules();

      const engine = await import("@/i18n/engine.js");
      const messages = nexSignVaultResources[language].common.app;
      expect(engine.startupMessages).toEqual({
        retry: nexSignVaultResources[language].common.actions.retry,
        stages: nexSignVaultResources[language].common.app.startupStages,
        starting: messages.starting,
        startupError: messages.startupError,
      });
      await engine.i18nReady;
    },
  );
});

it("uses the default startup language if browser storage cannot be read", async () => {
  vi.resetModules();
  const storageRead = vi.spyOn(Storage.prototype, "getItem");
  storageRead.mockImplementation(() => {
    throw new Error("storage unavailable");
  });
  try {
    const engine = await import("@/i18n/engine.js");
    expect(engine.startupMessages.starting).toBe(
      nexSignVaultResources[PORTUGUESE_LANGUAGE].common.app.starting,
    );
    await engine.i18nReady;
  } finally {
    storageRead.mockRestore();
  }
});
