import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { ContactsPage } from "@/modules/contacts/presentation/ContactsPage.js";
import {
  CONTACT,
  CONTACT_ACTIONS_TRIGGER,
  CONTACT_LABELS,
  createContactCollection,
  createContactTestPort,
  REFRESHED_LIST_CALLS,
  renderContactsPage,
  REQUEST_FAILURE_MESSAGE,
} from "@/test-utils/contacts-page.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", async () => {
  const translationModule = await import("@/test-utils/translation-mock.js");
  return translationModule.default;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("shows loading while the initial collection request is pending", () => {
  const contacts = createContactTestPort();
  contacts.list.mockImplementation(() => new Promise(() => undefined));
  renderContactsPage(contacts);
  expect(screen.getByText(CONTACT_LABELS.loading)).toBeInTheDocument();
  const region = screen.getByRole("region", { name: CONTACT_LABELS.loading });
  expect(region).toHaveAttribute("aria-busy", "true");
  expect(region.querySelector("button, a, input")).toBeNull();
});

it("keeps loaded contacts visible during a background refresh", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  renderContactsPage(contacts);
  expect(await screen.findByText(CONTACT.name)).toBeInTheDocument();
  contacts.list.mockImplementation(() => new Promise(() => undefined));
  await user.click(
    screen.getByRole("button", { name: CONTACT_ACTIONS_TRIGGER }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: CONTACT_LABELS.duplicate }),
  );
  await waitFor(() => {
    expect(contacts.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(screen.getByText(CONTACT.name)).toBeInTheDocument();
  expect(screen.queryByText(CONTACT_LABELS.loading)).not.toBeInTheDocument();
});

it("shows empty feedback after a successful empty collection response", async () => {
  const contacts = createContactTestPort();
  contacts.list.mockResolvedValue(createContactCollection([]));
  renderContactsPage(contacts);
  expect(await screen.findByText(CONTACT_LABELS.empty)).toBeInTheDocument();
});

it("does not display an old empty result for a new filter", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  contacts.list.mockResolvedValueOnce(createContactCollection([]));
  renderContactsPage(contacts);
  expect(await screen.findByText(CONTACT_LABELS.empty)).toBeInTheDocument();
  contacts.list.mockImplementation(() => new Promise(() => undefined));
  await user.click(
    screen.getByRole("combobox", { name: /secondary:contacts\.statusFilter/ }),
  );
  await user.click(
    screen.getByRole("option", { name: CONTACT_LABELS.archived }),
  );
  expect(screen.queryByText(CONTACT_LABELS.empty)).not.toBeInTheDocument();
  expect(screen.getByText(CONTACT_LABELS.loading)).toBeInTheDocument();
});

it("does not expose contacts from the previous workspace while loading", async () => {
  const contacts = createContactTestPort();
  const view = renderContactsPage(contacts);
  expect(await screen.findByText(CONTACT.name)).toBeInTheDocument();
  contacts.list.mockImplementation(() => new Promise(() => undefined));
  view.rerender(
    <QueryClientProvider client={view.client}>
      <ContactsPage
        contacts={contacts}
        onSearch={view.onSearch}
        search=""
        workspaceId="workspace-b"
      />
    </QueryClientProvider>,
  );
  expect(screen.queryByText(CONTACT.name)).not.toBeInTheDocument();
  expect(screen.getByText(CONTACT_LABELS.loading)).toBeInTheDocument();
});

it("shows recoverable feedback after a collection request fails", async () => {
  const failedContacts = createContactTestPort();
  failedContacts.list.mockRejectedValue(new Error(REQUEST_FAILURE_MESSAGE));
  renderContactsPage(failedContacts);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    CONTACT_LABELS.error,
  );
});
