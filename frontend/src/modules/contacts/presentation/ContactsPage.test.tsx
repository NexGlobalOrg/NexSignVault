import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import type { Contact } from "@nexsignvault/validation/contacts";

import {
  applySearchAndArchivedFilter,
  CONTACT,
  CONTACT_ACTIONS_TRIGGER,
  CONTACT_EDIT_DIALOG_LABELS,
  CONTACT_LABELS,
  createContactCollection,
  createContactTestPort,
  expectComposedContactCreateDialog,
  REFRESHED_LIST_CALLS,
  renderContactsPage,
  REQUEST_FAILURE_MESSAGE,
} from "@/test-utils/contacts-page.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
    translateErrorCode: (code: string) => code,
  }),
}));

/**
 * Count of mutation attempts after a failed first contact update.
 *
 * @remarks The retry is a second request through the same collection action.
 *
 */
const RETRIED_MUTATION_CALLS = 2;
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
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("loads the status restored from the contacts URL", async () => {
  window.history.replaceState(null, "", "/contacts?status=archived#list");
  const contacts = createContactTestPort();
  renderContactsPage(contacts);
  await waitFor(() => {
    expect(contacts.list).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        pageSize: 100,
        sortBy: "updatedAt",
        sortOrder: "desc",
        status: "archived",
      }),
      expect.any(AbortSignal),
    );
  });
  expect(window.location.hash).toBe("#list");
});

it("creates contacts through the port and reloads after successful creation", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  let resolveCreate: ((contact: Contact) => void) | undefined;
  contacts.create.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
  );
  renderContactsPage(contacts);

  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.primaryAction }),
  );
  const dialog = screen.getByRole("dialog", {
    name: CONTACT_LABELS.createDialogTitle,
  });
  expect(dialog).toHaveAccessibleDescription(
    CONTACT_LABELS.createDialogDescription,
  );
  const submit = await expectComposedContactCreateDialog(dialog);
  expect(submit).toBeDisabled();
  await user.type(screen.getByLabelText(CONTACT_LABELS.name), " New ");
  await user.type(
    screen.getByLabelText(CONTACT_LABELS.email),
    NEW_CONTACT_EMAIL,
  );
  await user.type(screen.getByLabelText(CONTACT_LABELS.company), NEW_COMPANY);
  fireEvent.click(submit);
  fireEvent.click(submit);
  expect(contacts.create).toHaveBeenCalledOnce();
  expect(submit).toBeDisabled();
  expect(
    screen.getByRole("status", { name: "secondary:contacts.creating" }),
  ).toBeInTheDocument();
  resolveCreate?.(CONTACT);

  await waitFor(() => {
    expect(contacts.create).toHaveBeenCalledWith(
      { name: "New", email: NEW_CONTACT_EMAIL, company: NEW_COMPANY },
      expect.any(AbortSignal),
    );
    expect(contacts.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
    expect(
      screen.queryByLabelText(CONTACT_LABELS.name),
    ).not.toBeInTheDocument();
  });
});

it("retains contact draft values when the create dialog is cancelled", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  const draftContactName = "Draft contact";
  renderContactsPage(contacts);

  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.primaryAction }),
  );
  const nameInput = screen.getByLabelText(CONTACT_LABELS.name);
  await user.type(nameInput, draftContactName);
  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.cancel }));
  await waitFor(() => {
    expect(
      screen.queryByRole("dialog", { name: CONTACT_LABELS.createDialogTitle }),
    ).not.toBeInTheDocument();
  });

  await user.click(
    screen.getByRole("button", { name: CONTACT_LABELS.primaryAction }),
  );
  expect(screen.getByLabelText(CONTACT_LABELS.name)).toHaveValue(
    draftContactName,
  );
  expect(contacts.create).not.toHaveBeenCalled();
});

it("filters, edits, duplicates, and archives contacts through the port", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  const { onSearch } = renderContactsPage(contacts);
  await screen.findByText(CONTACT.name);
  await applySearchAndArchivedFilter(user, contacts, onSearch);
  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.edit }));
  const nameInput = screen.getByLabelText(CONTACT_LABELS.name);
  await user.clear(nameInput);
  await user.type(nameInput, UPDATED_CONTACT_NAME);
  contacts.update.mockRejectedValueOnce(new Error(REQUEST_FAILURE_MESSAGE));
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
  const alerts = await screen.findAllByRole("alert");
  expect(alerts.length).toBeGreaterThan(0);
  expect(nameInput).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.save }));
  await waitFor(() => {
    expect(contacts.update).toHaveBeenCalledTimes(RETRIED_MUTATION_CALLS);
  });
});

it("edits a contact in a dedicated dialog and discards cancellation", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  renderContactsPage(contacts);
  await screen.findByText(CONTACT.name);

  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.edit }));
  const dialog = screen.getByRole("dialog", {
    name: CONTACT_EDIT_DIALOG_LABELS.title,
  });
  expect(dialog).toHaveAccessibleDescription(
    CONTACT_EDIT_DIALOG_LABELS.description,
  );
  const nameInput = screen.getByLabelText(CONTACT_LABELS.name);
  expect(nameInput).toHaveValue(CONTACT.name);
  expect(screen.getByLabelText(CONTACT_LABELS.email)).toHaveValue(
    CONTACT.email,
  );
  expect(screen.getByLabelText(CONTACT_LABELS.company)).toHaveValue(
    CONTACT.company,
  );

  await user.clear(nameInput);
  await user.type(nameInput, "Changed contact");
  await user.keyboard("{Escape}");
  expect(
    screen.getByRole("dialog", {
      name: CONTACT_EDIT_DIALOG_LABELS.title,
    }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.cancel }));
  await waitFor(() => {
    expect(
      screen.queryByRole("dialog", {
        name: CONTACT_EDIT_DIALOG_LABELS.title,
      }),
    ).not.toBeInTheDocument();
  });
  expect(contacts.update).not.toHaveBeenCalled();
  expect(screen.getByText(CONTACT.name)).toBeInTheDocument();
});

it("displays contact validation errors inside the edit dialog", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  renderContactsPage(contacts);
  await screen.findByText(CONTACT.name);

  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.edit }));
  const nameInput = screen.getByLabelText(CONTACT_LABELS.name);
  await user.clear(nameInput);
  await user.click(screen.getByRole("button", { name: CONTACT_LABELS.save }));

  expect(screen.getByRole("alert")).toHaveTextContent(
    CONTACT_EDIT_DIALOG_LABELS.invalidName,
  );
  expect(nameInput).toHaveAccessibleDescription(
    CONTACT_EDIT_DIALOG_LABELS.invalidName,
  );
  expect(contacts.update).not.toHaveBeenCalled();
});

it("restores an archived contact through the workspace port", async () => {
  const user = userEvent.setup();
  const contacts = createContactTestPort();
  const archived = { ...CONTACT, status: "archived" as const };
  contacts.list.mockResolvedValue(createContactCollection([archived]));
  contacts.update.mockResolvedValue({ ...archived, status: "active" });
  renderContactsPage(contacts);
  await screen.findByText(archived.name);

  await user.click(
    screen.getByRole("button", { name: CONTACT_ACTIONS_TRIGGER }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: CONTACT_LABELS.restore }),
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
  let resolveDuplicate: ((contact: Contact) => void) | undefined;
  contacts.duplicate.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveDuplicate = resolve;
      }),
  );
  renderContactsPage(contacts);
  await screen.findByText(CONTACT.name);
  await user.click(
    screen.getByRole("button", { name: CONTACT_ACTIONS_TRIGGER }),
  );
  const duplicate = await screen.findByRole("menuitem", {
    name: CONTACT_LABELS.duplicate,
  });
  await user.click(duplicate);
  expect(contacts.duplicate).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("status", { name: "secondary:contacts.duplicating" }),
  ).toBeInTheDocument();
  resolveDuplicate?.(CONTACT);
  await waitFor(() => {
    expect(contacts.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(contacts.duplicate).toHaveBeenCalledWith(
    CONTACT.id,
    expect.any(AbortSignal),
  );
  await waitFor(() => {
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
  await user.click(
    screen.getByRole("button", { name: CONTACT_ACTIONS_TRIGGER }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: CONTACT_LABELS.archive }),
  );
  expect(contacts.update).toHaveBeenLastCalledWith(
    CONTACT.id,
    { status: "archived" },
    expect.any(AbortSignal),
  );
});
