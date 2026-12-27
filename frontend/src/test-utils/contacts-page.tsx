import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import { paginationConstraints } from "@nexsignvault/contracts";
import type {
  Contact,
  ContactCollection,
} from "@nexsignvault/validation/contacts";

import type { ContactPort } from "@/modules/contacts/application/index.js";
import { ContactsPage } from "@/modules/contacts/presentation/index.js";

import type { UserEvent } from "@testing-library/user-event";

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
export const CONTACT: Contact = {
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
export const CONTACT_LABELS = {
  name: "secondary:contacts.name",
  email: "secondary:contacts.email",
  company: "secondary:contacts.company",
  create: "secondary:contacts.create",
  cancel: "secondary:contacts.cancel",
  primaryAction: "secondary:contacts.primaryAction",
  createDialogTitle: "secondary:contacts.createDialogTitle",
  createDialogDescription: "secondary:contacts.createDialogDescription",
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
 * Accessible label used by the contextual contact action trigger.
 *
 * @remarks
 * The translation mock returns the translation key itself.
 *
 */
export const CONTACT_ACTIONS_TRIGGER = "secondary:contacts.actionsAccessible";

/**
 * Accessible labels used by the dedicated contact edit dialog.
 *
 * @remarks
 * The translation mock returns the translation key itself.
 *
 */
export const CONTACT_EDIT_DIALOG_LABELS = {
  title: "secondary:contacts.editDialogTitle",
  description: "secondary:contacts.editDialogDescription",
  invalidName: "secondary:contacts.invalidName",
} as const;

/**
 * Asserts the composed footer and initial focus of the create dialog.
 *
 * @remarks
 * The helper keeps the create-flow test within the function length limit.
 *
 * @param dialog - Opened create dialog element.
 *
 * @returns The primary create submit button.
 *
 */
export async function expectComposedContactCreateDialog(dialog: HTMLElement) {
  const dialogFooter = dialog.querySelector("footer");
  expect(dialogFooter).not.toBeNull();
  expect(
    screen.getByRole("button", { name: "common:actions.close" }),
  ).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByLabelText(CONTACT_LABELS.name)).toHaveFocus();
  });
  const cancelButton = screen.getByRole("button", {
    name: CONTACT_LABELS.cancel,
  });
  const submit = screen.getByRole("button", { name: CONTACT_LABELS.create });
  expect(dialogFooter).toContainElement(cancelButton);
  expect(dialogFooter).toContainElement(submit);
  expect(
    cancelButton.compareDocumentPosition(submit) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  return submit;
}

/**
 * Count of collection reads after a successful creation mutation.
 *
 * @remarks Creation follows the initial list request with one refresh.
 *
 */
export const REFRESHED_LIST_CALLS = 2;
/**
 * Stable request failure text used by recoverable mutation scenarios.
 *
 * @remarks User-facing feedback is intentionally localized separately.
 *
 */
export const REQUEST_FAILURE_MESSAGE = "request failed";

/**
 * Builds a validated paginated contact collection for presentation tests.
 *
 * @param items - Contacts returned in the requested page.
 *
 * @returns A contact collection with consistent first-page pagination metadata.
 *
 * @remarks The presentation query requests the maximum page size, so test
 * fixtures place every returned contact on the first page.
 *
 */
export function createContactCollection(
  items: readonly Contact[],
): ContactCollection {
  const totalItems = items.length;
  const hasItems = totalItems > 0;
  return {
    items: [...items],
    page: paginationConstraints.defaultPage,
    pageSize: paginationConstraints.maximumPageSize,
    totalItems,
    totalPages: hasItems ? 1 : 0,
  };
}

/**
 * Builds an isolated contact application port for presentation tests.
 *
 * @returns Spies implementing the complete contact operation boundary.
 *
 * @remarks Tests configure collection and mutation results independently.
 *
 */
export function createContactTestPort() {
  return {
    list: vi
      .fn<ContactPort["list"]>()
      .mockResolvedValue(createContactCollection([CONTACT])),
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
 * @returns The rendered page, query client and search callback spy.
 *
 * @remarks The workspace ID is fixed to keep query assertions deterministic.
 *
 */
export function renderContactsPage(contacts: ContactPort, search = "") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const onSearch = vi.fn();
  const view = render(
    <QueryClientProvider client={client}>
      <ContactsPage
        contacts={contacts}
        onSearch={onSearch}
        search={search}
        workspaceId="workspace-a"
      />
    </QueryClientProvider>,
  );
  return { ...view, client, onSearch };
}

/**
 * Isolated contact port returned by the presentation test factory.
 *
 * @remarks
 * Individual scenarios configure its collection and mutation spies.
 *
 */
type ContactTestPort = ReturnType<typeof createContactTestPort>;
/**
 * Search callback spy owned by the rendered contacts page.
 *
 * @remarks
 * The application shell normally owns this callback.
 *
 */
type ContactSearchSpy = ReturnType<typeof renderContactsPage>["onSearch"];

/**
 * Applies the search text and archived filter, then verifies the list query.
 *
 * @remarks
 * The helper covers the shared filtering setup used by the interaction test.
 *
 * @param user - User-event instance driving pointer and keyboard input.
 *
 * @param contacts - Contact port whose list spy is asserted.
 *
 * @param onSearch - Search callback spy owned by the rendered page.
 *
 * @returns Nothing; assertions run after the controls settle.
 *
 */
export async function applySearchAndArchivedFilter(
  user: UserEvent,
  contacts: ContactTestPort,
  onSearch: ContactSearchSpy,
): Promise<void> {
  fireEvent.change(screen.getByLabelText(CONTACT_LABELS.search), {
    target: { value: CONTACT.name },
  });
  expect(onSearch).toHaveBeenCalledWith(CONTACT.name);
  await user.click(
    screen.getByRole("combobox", { name: /secondary:contacts\.statusFilter/ }),
  );
  await user.click(
    screen.getByRole("option", { name: CONTACT_LABELS.archived }),
  );
  await waitFor(() => {
    expect(contacts.list).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: paginationConstraints.defaultPage,
        pageSize: paginationConstraints.maximumPageSize,
        sortBy: "updatedAt",
        sortOrder: paginationConstraints.defaultSortOrder,
        status: "archived",
      }),
      expect.any(AbortSignal),
    );
  });
}
