import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { EnvelopeTable } from "@/modules/envelopes/presentation/components/EnvelopeTable.js";
import {
  EnvelopeDisplayStatuses,
  type Envelope,
} from "@/modules/envelopes/presentation/models/envelope.js";

/**
 * Representative in-memory envelope rendered by the table interaction test.
 *
 * @remarks
 * Its pending signature status exercises the status and accessible action rows.
 *
 */
const envelope: Envelope = {
  id: "NX-2025-084",
  title: "Acordo de prestação de serviços",
  recipient: "Mariana Costa",
  initials: "MC",
  status: EnvelopeDisplayStatuses.AwaitingSignature,
  updatedAt: "Há 12 min",
};

/**
 * Counts placeholders expected before the first collection response.
 *
 * @remarks
 * The fixture renders one placeholder for each table column.
 *
 */
const EXPECTED_SKELETON_ROW_COUNT = 4;

/**
 * Counts decorative skeleton shapes in four five-column loading rows.
 *
 * @remarks
 * Five table columns are represented in every placeholder row.
 *
 */
const EXPECTED_SKELETON_CELL_COUNT = 24;

/**
 * Data attribute carrying the shared column alignment contract.
 *
 * @remarks
 * Assertions compare header, loaded cell, and loading cell values.
 *
 */
const ALIGNMENT_ATTRIBUTE = "data-alignment";

afterEach(cleanup);

it("opens an envelope from its accessible document action", () => {
  const onOpen = vi.fn();

  render(<EnvelopeTable envelopes={[envelope]} onOpen={onOpen} />);
  fireEvent.click(
    screen.getByRole("button", { name: /Ver Acordo de prestação/ }),
  );

  expect(onOpen).toHaveBeenCalledWith(envelope);
});

it("renders labelled skeleton rows instead of treating initial loading as empty", () => {
  render(<EnvelopeTable envelopes={[]} loading onOpen={vi.fn()} />);

  const loadingRegion = screen.getByRole("region", {
    name: "Carregando envelopes…",
  });
  expect(loadingRegion.getAttribute("aria-busy")).toBe("true");
  expect(document.querySelectorAll("tbody tr")).toHaveLength(
    EXPECTED_SKELETON_ROW_COUNT,
  );
  expect(
    document.querySelectorAll("tbody span[aria-hidden='true']"),
  ).toHaveLength(EXPECTED_SKELETON_CELL_COUNT);
});

it("keeps cached envelope rows visible and busy during a refresh", () => {
  render(
    <EnvelopeTable
      envelopes={[envelope]}
      isFetching
      loading
      onOpen={vi.fn()}
    />,
  );

  expect(
    screen.getByRole("row", { name: /Acordo de prestação/ }),
  ).toBeVisible();
  expect(
    screen.getByRole("region", { name: "Resultados de envelopes" }),
  ).toHaveAttribute("aria-busy", "true");
  expect(document.querySelectorAll("tbody[aria-hidden='true']")).toHaveLength(
    0,
  );
});

it("inherits one column alignment across headers, cells, and loading skeletons", () => {
  const { rerender } = render(
    <EnvelopeTable
      envelopes={[envelope]}
      onOpen={vi.fn()}
      onSortChange={vi.fn()}
      sort={{ direction: "asc", key: "updatedAt" }}
    />,
  );
  const expected = ["left", "left", "center", "left", "center"];
  const headers = screen.getAllByRole("columnheader");
  expect(
    headers.map((header) => header.getAttribute(ALIGNMENT_ATTRIBUTE)),
  ).toEqual(expected);
  expect(headers[3]?.querySelector("button")).not.toBeNull();
  const cells = screen.getAllByRole("cell");
  expect(
    cells
      .slice(0, expected.length)
      .map((cell) => cell.getAttribute(ALIGNMENT_ATTRIBUTE)),
  ).toEqual(expected);

  rerender(<EnvelopeTable envelopes={[]} loading onOpen={vi.fn()} />);
  expect(
    screen
      .getAllByRole("columnheader")
      .map((header) => header.getAttribute(ALIGNMENT_ATTRIBUTE)),
  ).toEqual(expected);
  expect(
    Array.from(document.querySelectorAll("tbody tr:first-child td")).map(
      (cell) => cell.getAttribute(ALIGNMENT_ATTRIBUTE),
    ),
  ).toEqual(expected);
});
