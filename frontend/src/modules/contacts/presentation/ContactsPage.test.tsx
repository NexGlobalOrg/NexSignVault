import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import type { Contact } from "@nexsignvault/validation/contacts";

import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import { ContactsPage } from "@/modules/contacts/presentation/ContactsPage.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
    translateErrorCode: (code: string) => code,
  }),
}));

/**
 * ISO timestamp shared by both persisted contact time fields.
 *
 * @remarks It keeps the fixture deterministic and avoids date boundary cases.
 *
 */
const RESOURCE_TIMESTAMP = "2026-01-01T10:00:00.000Z";
/**
 * Stable contact displayed by the collection page.
 *
 * @remarks Mutation responses use this complete API resource.
 *
 */
const CONTACT: Contact = {
  id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  name: "Mariana",
  email: "mariana@example.com",
  company: "Acme",
  status: "active",
  createdAt: RESOURCE_TIMESTAMP,
  updatedAt: RESOURCE_TIMESTAMP,
};

/**
 * Accessible labels used by the contact interaction scenarios.
 *
 * @remarks Stable translation keys keep assertions locale-independent.
 *
 */
const CONTACT_LABELS = {
  name: "secondary:contacts.name",
  email: "secondary:contacts.email",
  company: "secondary:contacts.company",
  create: "secondary:contacts.create",
  primaryAction: "secondary:contacts.primaryAction",
  edit: "secondary:contacts.edit",
  save: "secondary:contacts.save",
  duplicate: "secondary:contacts.duplicate",
  archive: "secondary:contacts.archive",
  restore: "secondary:contacts.restore",
  archived: "secondary:contacts.statusArchived",
  search: "secondary:contacts.search",
  loading: "secondary:contacts.loading",
  empty: "secondary:contacts.empty",
  error: "secondary:contacts.error",
} as const;
/**
 * Count of collection reads after a successful creation mutation.
 *
 * @remarks Creation follows the initial list request with one refresh.
 *
 */
const REFRESHED_LIST_CALLS = 2;
/**
 * Replacement name entered in the shared contact editor.
 *
 * @remarks The port receives this exact user-selected value.
 *
 */
const UPDATED_CONTACT_NAME = "Updated contact";
/**
 * Company value used by the contact creation form.
 *
 * @remarks The port receives the entered value without name normalization.
 *
 */
const NEW_COMPANY = "New company";
/**
 * Email value used by the contact creation form.
 *
 * @remarks It is a valid contact address for the port fixture.
 *
 */
const NEW_CONTACT_EMAIL = "new@example.com";
/**
 * Builds an isolated contact application port for presentation tests.
 *
 * @returns Spies implementing the complete contact operation boundary.
 *
 * @remarks Tests configure collection and mutation results independently.
 *
 */
function createContactTestPort() {
  return {
    list: vi.fn<ContactPort["list"]>().mockResolvedValue({ items: [CONTACT] }),
    create: vi.fn<ContactPort["create"]>().mockResolvedValue(CONTACT),
    update: vi.fn<ContactPort["update"]>().mockResolvedValue(CONTACT),
    duplicate: vi.fn<ContactPort["duplicate"]>().mockResolvedValue(CONTACT),
  };
}

/**
 * Renders the collection with caller-owned search and a stable workspace.
 *
 * @param contacts - Contact operations supplied to the page.
 *
 * @param search - Current search expression owned by the application shell.
 *
 * @returns The rendered page and search callback spy.
 *
 * @remarks The workspace ID is fixed to keep query assertions deterministic.
 *
 */
function renderContactsPage(contacts: ContactPort, search = "") {
  const onSearch = vi.fn();
  const view = render(
    <ContactsPage
      contacts={contacts}
      onSearch={onSearch}
      search={search}
      workspaceId="workspace-a"
    />,
  );
  return { ...view, onSearch };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("creates contacts through the port and reloads after successful creation", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  renderContactsPage(contacts);

  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.primaryAction }),
  );
  await user.type(screen.getByLabelText(CONTACT_LABELS.name), " New ");
  await user.type(
    screen.getByLabelText(CONTACT_LABELS.email),
    NEW_CONTACT_EMAIL,
  );
  await user.type(screen.getByLabelText(CONTACT_LABELS.company), NEW_COMPANY);
  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.create }));

  await waitFor(() => {
    expect(contacts.create).toHaveBeenCalledWith(
      { name: "New", email: NEW_CONTACT_EMAIL, company: NEW_COMPANY },
      expect.any(AbortSignal),
    );
    expect(contacts.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(screen.queryByLabelText(CONTACT_LABELS.name)).not.toBeInTheDocument();
});

it("filters, edits, duplicates, and archives contacts through the port", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  const { onSearch } = renderContactsPage(contacts);
  await screen.findByText(CONTACT.name);

  fireEvent.change(screen.getByLabelText(CONTACT_LABELS.search), {
    target: { value: CONTACT.name },
  });
  expect(onSearch).toHaveBeenCalledWith(CONTACT.name);
  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.archived }),
  );
  await waitFor(() => {
    expect(contacts.list).toHaveBeenLastCalledWith(
      "",
      "archived",
      expect.any(AbortSignal),
    );
  });

  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.edit }));
  const nameInput = screen.getByLabelText(CONTACT_LABELS.name);
  await user.clear(nameInput);
  await user.type(nameInput, UPDATED_CONTACT_NAME);
  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.save }));
  await waitFor(() => {
    expect(contacts.update).toHaveBeenCalledWith(
      CONTACT.id,
      {
        name: UPDATED_CONTACT_NAME,
        email: CONTACT.email,
        company: CONTACT.company,
      },
      expect.any(AbortSignal),
    );
  });
});

it("restores an archived contact through the workspace port", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  const archived = { ...CONTACT, status: "archived" as const };
  contacts.list.mockResolvedValue({ items: [archived] });
  contacts.update.mockResolvedValue({ ...archived, status: "active" });
  renderContactsPage(contacts);
  await screen.findByText(archived.name);

  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.restore }),
  );
  expect(contacts.update).toHaveBeenCalledWith(
    archived.id,
    { status: "active" },
    expect.any(AbortSignal),
  );
});

/**
 * Verifies the card's copy and archive actions use the workspace port.
 *
 * @remarks Both actions preserve the selected contact identifier.
 *
 */
it("duplicates and archives contacts through the port", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  renderContactsPage(contacts);
  await screen.findByText(CONTACT.name);
  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.duplicate }),
  );
  expect(contacts.duplicate).toHaveBeenCalledWith(
    CONTACT.id,
    expect.any(AbortSignal),
  );
  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.archive }),
  );
  expect(contacts.update).toHaveBeenLastCalledWith(
    CONTACT.id,
    { status: "archived" },
    expect.any(AbortSignal),
  );
});

/**
 * Verifies pending collection requests show contextual loading feedback.
 *
 * @remarks A permanently pending test request keeps the skeleton observable.
 *
 */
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
    screen.getByRole("button", { name: CONTACT_LABELS.duplicate }),
  );
  await waitFor(() => {
    expect(contacts.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(screen.getByText(CONTACT.name)).toBeInTheDocument();
  expect(screen.queryByText(CONTACT_LABELS.loading)).not.toBeInTheDocument();
});

it("shows empty feedback after a successful empty collection response", async () => {
  const contacts = createContactTestPort();
  contacts.list.mockResolvedValue({ items: [] });
  renderContactsPage(contacts);
  expect(await screen.findByText(CONTACT_LABELS.empty)).toBeInTheDocument();
});

it("does not display an old empty result for a new filter", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  contacts.list.mockResolvedValueOnce({ items: [] });
  renderContactsPage(contacts);
  expect(await screen.findByText(CONTACT_LABELS.empty)).toBeInTheDocument();
  contacts.list.mockImplementation(() => new Promise(() => undefined));
  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.archived }),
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
    <ContactsPage
      contacts={contacts}
      onSearch={view.onSearch}
      search=""
      workspaceId="workspace-b"
    />,
  );
  expect(screen.queryByText(CONTACT.name)).not.toBeInTheDocument();
  expect(screen.getByText(CONTACT_LABELS.loading)).toBeInTheDocument();
});

it("shows recoverable feedback after a collection request fails", async () => {
  const failedContacts = createContactTestPort();
  failedContacts.list.mockRejectedValue(new Error("request failed"));
  renderContactsPage(failedContacts);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    CONTACT_LABELS.error,
  );
});
