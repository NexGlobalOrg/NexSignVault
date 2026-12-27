import { Button, TextInput } from "@nex-ui/react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { ListingToolbar } from "@/shared/components/ListingToolbar.js";

/**
 * Accessible label for the document search fixture input.
 *
 * @remarks
 * The toolbar tests query the same name used by the rendered control.
 *
 */
const SEARCH_DOCUMENTS_LABEL = "Search documents";
/**
 * Selector for the toolbar's reserved count slot.
 *
 * @remarks
 * Count geometry tests inspect this slot across loading and loaded states.
 *
 */
const COUNT_SLOT_SELECTOR = ".listing-toolbar-count";

afterEach(() => {
  cleanup();
});

it("renders leading, search, controls, and count slots in order", () => {
  const view = render(
    <ListingToolbar
      controls={<Button type="button">Filter</Button>}
      count="12 documents"
      leading={<Button type="button">All</Button>}
      search={<TextInput aria-label={SEARCH_DOCUMENTS_LABEL} />}
    />,
  );
  const toolbar = view.container.querySelector(".listing-toolbar");
  expect(toolbar).not.toBeNull();
  const slotClasses = Array.from(
    toolbar?.querySelectorAll(":scope > *") ?? [],
  ).map((element) => element.className);
  expect(slotClasses).toEqual([
    "listing-toolbar-leading",
    "listing-toolbar-search",
    "listing-toolbar-controls",
    "listing-toolbar-count",
  ]);
  expect(
    screen.getByRole("textbox", { name: SEARCH_DOCUMENTS_LABEL }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "All" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument();
  expect(screen.getByText("12 documents")).toBeInTheDocument();
});

it("keeps the count slot present when no count is available", () => {
  const view = render(
    <ListingToolbar search={<TextInput aria-label="Search contacts" />} />,
  );
  const countSlot = view.container.querySelector(COUNT_SLOT_SELECTOR);
  expect(countSlot).not.toBeNull();
  expect(countSlot?.textContent).toBe("");
  expect(view.container.querySelector(".listing-toolbar-leading")).toBeNull();
  expect(view.container.querySelector(".listing-toolbar-controls")).toBeNull();
});

it("reserves count geometry with a placeholder while the count loads", () => {
  const view = render(
    <ListingToolbar
      isCountPending
      search={<TextInput aria-label="Search templates" />}
    />,
  );
  const countSlot = view.container.querySelector(COUNT_SLOT_SELECTOR);
  expect(countSlot?.firstElementChild).not.toBeNull();
  expect(countSlot?.firstElementChild?.getAttribute("aria-hidden")).toBe(
    "true",
  );
});
