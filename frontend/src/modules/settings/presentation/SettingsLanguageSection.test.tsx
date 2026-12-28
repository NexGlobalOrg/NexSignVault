import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SettingsLanguageSection } from "@/modules/settings/presentation/SettingsLanguageSection.js";

/**
 * Translation mock observed by persisted-language assertions.
 *
 * @remarks It resolves only when the server preference update succeeded.
 *
 */
const changeLanguageMock = vi.fn().mockResolvedValue(undefined);
/**
 * Translation key for the English option.
 *
 * @remarks The test translator returns keys unchanged for accessible-name checks.
 *
 */
const ENGLISH_LANGUAGE = "common:language.english";
/**
 * Translation key for the Portuguese option.
 *
 * @remarks It is selected in persistence and error-recovery test cases.
 *
 */
const PORTUGUESE_LANGUAGE = "common:language.portugueseBrazil";

/**
 * Waits for language persistence and translation application to both complete.
 *
 * @remarks The callback runs outside the test body to keep assertions isolated.
 *
 * @param updatePreferences - Session preference spy for the active test.
 *
 * @returns Promise resolving when both observable calls match the selection.
 *
 */
async function waitForLanguagePersistence(
  updatePreferences: ReturnType<typeof vi.fn>,
): Promise<void> {
  await waitFor(() => {
    expect(updatePreferences).toHaveBeenCalledWith({ language: "pt-BR" });
    expect(changeLanguageMock).toHaveBeenCalledWith("pt-BR");
  });
}

/**
 * Opens the language combobox and selects an option by its localized name.
 *
 * @remarks This keeps test bodies focused on preference persistence behavior.
 *
 * @param optionName - Accessible option name returned by the test translator.
 *
 * @returns Promise resolving after the option is selected.
 *
 */
async function selectLanguage(optionName: string): Promise<void> {
  const trigger = screen.getByRole("combobox", {
    name: /common:language.label/,
  });
  fireEvent.click(trigger);
  const option = await screen.findByRole("option", { name: optionName });
  fireEvent.click(option);
}

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    t: (key: string) => key,
    language: "en",
    changeLanguage: changeLanguageMock,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("SettingsLanguageSection", () => {
  it("persists a selected language before applying it", async () => {
    const updatePreferences = vi.fn().mockResolvedValue(true);
    render(
      <SettingsLanguageSection
        language="en"
        updatePreferences={updatePreferences}
      />,
    );
    await selectLanguage(PORTUGUESE_LANGUAGE);

    await waitForLanguagePersistence(updatePreferences);
  });

  it("does not persist the already active language", async () => {
    const updatePreferences = vi.fn().mockResolvedValue(true);
    render(
      <SettingsLanguageSection
        language="en"
        updatePreferences={updatePreferences}
      />,
    );
    await selectLanguage(ENGLISH_LANGUAGE);

    expect(updatePreferences).not.toHaveBeenCalled();
    expect(changeLanguageMock).not.toHaveBeenCalled();
  });

  it("shows language update failure and retains the current locale", async () => {
    const updatePreferences = vi.fn().mockResolvedValue(false);
    render(
      <SettingsLanguageSection
        language="en"
        updatePreferences={updatePreferences}
      />,
    );
    await selectLanguage(PORTUGUESE_LANGUAGE);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "common:toast.languageChangeFailed",
    );
    expect(changeLanguageMock).not.toHaveBeenCalled();
  });
});
