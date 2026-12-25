import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { envelopeListConstraints } from "@nexsignvault/contracts";

import { EnvelopePagination } from "@/modules/envelopes/presentation/components/EnvelopePagination.js";

/**
 * Accessible label identifying the backward page control.
 *
 * @remarks
 * It is used in page-boundary assertions.
 *
 */
const PREVIOUS_PAGE_LABEL = "envelopes:envelope.list.previousPage";
/**
 * Accessible label identifying the forward page control.
 *
 * @remarks
 * It is used when requesting the next server page.
 *
 */
const NEXT_PAGE_LABEL = "envelopes:envelope.list.nextPage";
/**
 * Accessible label identifying the rows-per-page selector.
 *
 * @remarks
 * The control also includes the currently selected page-size value.
 *
 */
const PAGE_SIZE_LABEL = "envelopes:envelope.list.pageSize";
/**
 * Number of pages used to test a final-page navigation boundary.
 *
 * @remarks
 * The first page in the scenario requests the next page and receives this one.
 *
 */
const THREE_PAGE_COUNT = 3;

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    t: (key: string, values?: Record<string, number>) => {
      const hasRangeValues = values !== undefined;
      const hasPageValue = values?.["page"] !== undefined;

      if (hasPageValue) {
        return `${key} ${values["page"]}`;
      }

      return hasRangeValues
        ? `${key} ${values["from"]}-${values["to"]} of ${values["total"]}`
        : key;
    },
  }),
}));

afterEach(cleanup);

it("shows the current range and requests only available adjacent pages", () => {
  const onPageChange = vi.fn();

  render(
    <EnvelopePagination
      onFocusedRemoval={vi.fn()}
      onPageChange={onPageChange}
      onPageSizeChange={vi.fn()}
      page={2}
      pageSize={10}
      pageSizeOptions={envelopeListConstraints.pageSizeOptions}
      totalItems={26}
    />,
  );

  expect(
    screen.getByText("envelopes:envelope.list.pagination 11-20 of 26"),
  ).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: PREVIOUS_PAGE_LABEL }));
  fireEvent.click(screen.getByRole("button", { name: NEXT_PAGE_LABEL }));

  expect(onPageChange.mock.calls).toEqual([[1], [THREE_PAGE_COUNT]]);
  expect(
    screen.getByRole("combobox", { name: new RegExp(`${PAGE_SIZE_LABEL} 10`) }),
  ).toBeInTheDocument();
});

it("disables unavailable navigation when the result fits on one page", () => {
  const onPageChange = vi.fn();
  render(
    <EnvelopePagination
      onFocusedRemoval={vi.fn()}
      onPageChange={onPageChange}
      onPageSizeChange={vi.fn()}
      page={1}
      pageSize={25}
      pageSizeOptions={envelopeListConstraints.pageSizeOptions}
      totalItems={1}
    />,
  );

  expect(
    screen.getByRole("button", { name: PREVIOUS_PAGE_LABEL }),
  ).toBeDisabled();
  expect(screen.getByRole("button", { name: NEXT_PAGE_LABEL })).toBeDisabled();
  expect(onPageChange).not.toHaveBeenCalled();
});
