import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppSections, type SecondarySection } from "@/app/navigation.js";
import {
  secondaryPageContent,
  secondaryPageSimulationMessageKeys,
} from "@/modules/dashboard/data/secondary-page-content.js";
import { SecondaryPage } from "@/modules/dashboard/presentation/pages/SecondaryPage.js";

/**
 * Representative localized labels used by the translation mock.
 *
 * @remarks
 * These values make filtering assertions reflect user-visible text.
 *
 */
const translations = vi.hoisted(() => ({
  serviceAgreement: "Service agreement",
  serviceAgreementMeta: "Updated this morning",
  confidentialityAgreement: "Confidentiality agreement",
  confidentialityMeta: "Updated yesterday",
  projectProposal: "Project proposal",
  projectProposalMeta: "Updated last week",
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => {
      switch (key) {
        case "secondary:documents.fileAgreement":
          return translations.serviceAgreement;
        case "secondary:documents.fileAgreementMeta":
          return translations.serviceAgreementMeta;
        case "secondary:documents.fileConfidentiality":
          return translations.confidentialityAgreement;
        case "secondary:documents.fileConfidentialityMeta":
          return translations.confidentialityMeta;
        case "secondary:documents.fileProposal":
          return translations.projectProposal;
        case "secondary:documents.fileProposalMeta":
          return translations.projectProposalMeta;
        default:
          return key;
      }
    },
  }),
}));

/**
 * Controlled initial props used by the secondary-page tests.
 *
 * @remarks
 * The search query is empty and callbacks are replaceable spies.
 *
 */
const BASE_PROPS: Parameters<typeof SecondaryPage>[0] = {
  onBack: vi.fn(),
  onSearch: vi.fn(),
  onToast: vi.fn(),
  search: "",
  section: AppSections.Documents,
};

afterEach(cleanup);

it("renders section entries and reports simulated actions through the toast callback", () => {
  const onToast = vi.fn();

  render(<SecondaryPage {...BASE_PROPS} onToast={onToast} />);

  expect(
    screen.getByRole("heading", {
      name: secondaryPageContent[AppSections.Documents].titleKey,
    }),
  ).toBeTruthy();
  expect(screen.getByText(translations.serviceAgreement)).toBeTruthy();
  expect(screen.getByText(translations.confidentialityAgreement)).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", {
      name: secondaryPageContent[AppSections.Documents].primaryActionKey,
    }),
  );
  fireEvent.click(screen.getByText(translations.serviceAgreement));

  expect(onToast.mock.calls).toEqual([
    [secondaryPageSimulationMessageKeys[AppSections.Documents]],
    [secondaryPageSimulationMessageKeys[AppSections.Documents]],
  ]);
});

it("filters localized titles and metadata and allows the controlled query to clear", () => {
  const onSearch = vi.fn();
  const { rerender } = render(
    <SecondaryPage {...BASE_PROPS} onSearch={onSearch} />,
  );
  const search = screen.getByRole("textbox", {
    name: "secondary:documents.search",
  });

  const searchQuery = "  CONFIDENTIALITY ";
  fireEvent.change(search, { target: { value: searchQuery } });
  expect(onSearch).toHaveBeenCalledWith(searchQuery);

  rerender(
    <SecondaryPage {...BASE_PROPS} onSearch={onSearch} search={searchQuery} />,
  );

  expect(screen.getByText("1")).toBeTruthy();
  expect(screen.getByText(translations.confidentialityAgreement)).toBeTruthy();
  expect(screen.queryByText(translations.serviceAgreement)).toBeNull();

  const metadataSearchQuery = "YESTERDAY";
  fireEvent.change(search, { target: { value: metadataSearchQuery } });
  expect(onSearch).toHaveBeenLastCalledWith(metadataSearchQuery);
  rerender(
    <SecondaryPage
      {...BASE_PROPS}
      onSearch={onSearch}
      search={metadataSearchQuery}
    />,
  );
  expect(screen.getByText(translations.confidentialityAgreement)).toBeTruthy();
  expect(screen.queryByText(translations.serviceAgreement)).toBeNull();

  fireEvent.click(
    screen.getByRole("button", { name: "common:app.clearSearch" }),
  );

  expect(onSearch).toHaveBeenLastCalledWith("");
});

it("returns to the overview from the planned-feature card", () => {
  const onBack = vi.fn();

  render(<SecondaryPage {...BASE_PROPS} onBack={onBack} />);

  fireEvent.click(
    screen.getByRole("button", { name: /secondary:backToOverview/ }),
  );

  expect(onBack).toHaveBeenCalledOnce();
});

it.each([
  AppSections.Documents,
  AppSections.Templates,
  AppSections.Contacts,
] satisfies readonly SecondarySection[])(
  "uses the selected section's content and action message for %s",
  (section) => {
    const onToast = vi.fn();

    render(
      <SecondaryPage {...BASE_PROPS} onToast={onToast} section={section} />,
    );

    expect(
      screen.getByRole("heading", {
        name: secondaryPageContent[section].titleKey,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: secondaryPageContent[section].primaryActionKey,
      }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: secondaryPageContent[section].primaryActionKey,
      }),
    );

    expect(onToast).toHaveBeenCalledWith(
      secondaryPageSimulationMessageKeys[section],
    );
  },
);
