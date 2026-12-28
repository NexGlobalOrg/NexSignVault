import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, it, expect, vi } from "vitest";

import { paginationConstraints } from "@nexsignvault/contracts";
import type { Contact } from "@nexsignvault/validation/contacts";

import type { ContactPort } from "@/modules/contacts/application/index.js";
import { CreateEnvelopeModal } from "@/modules/envelopes/presentation/components/CreateEnvelopeModal.js";

/**
 * Workspace scope supplied by the shell to recipient selection.
 *
 * @remarks The query key separates active contacts from other workspaces.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Accessible label identifying the editable recipient address.
 *
 * @remarks Manual entry remains available when no contact is selected.
 *
 */
const RECIPIENT_EMAIL_LABEL = "E-mail do primeiro participante";
/**
 * Recipient email entered while the contact port is recovering.
 *
 * @remarks It verifies that a failed lookup does not block manual entry.
 *
 */
const MANUAL_RECIPIENT_EMAIL = "manual@example.com";
/**
 * Retry count after one failed contact query and a successful retry.
 *
 * @remarks
 * The first call fails and the next call returns the empty collection.
 *
 */
const EXPECTED_RETRY_COUNT = 2;
/**
 * Status requested for the recipient picker and represented in its fixture.
 *
 * @remarks Archived contacts are not offered for envelope creation.
 *
 */
const ACTIVE_CONTACT_STATUS = "active";
/**
 * Stable contact timestamp used for deterministic query fixtures.
 *
 * @remarks The selected contact is not testing timestamp display behavior.
 *
 */
const CONTACT_TIMESTAMP = "2026-01-01T10:00:00.000Z";
/**
 * Contact lookup error shown when the port rejects its initial request.
 *
 * @remarks The same form remains usable while this alert is present.
 *
 */
const CONTACT_LOOKUP_ERROR =
  "Não foi possível carregar os contatos. Informe o e-mail manualmente ou tente novamente.";
/**
 * Saved contact returned by the workspace contact port.
 *
 * @remarks Its email is copied into the form when the user selects it.
 *
 */
const SAVED_CONTACT: Contact = {
  id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  name: "Mariana Costa",
  email: "mariana@example.com",
  company: "Acme",
  status: ACTIVE_CONTACT_STATUS,
  createdAt: CONTACT_TIMESTAMP,
  updatedAt: CONTACT_TIMESTAMP,
};

/**
 * Creates a paginated contact collection matching the list port response.
 *
 * @remarks
 * Contact lookup returns pagination metadata with its items; the picker reads
 * the page and total page count to expose incremental loading correctly.
 *
 * @param items - Contact records included on the single response page.
 *
 * @returns A paginated collection whose totals match the supplied contacts.
 *
 */
function createContactCollectionFixture(items: readonly Contact[]) {
  const hasItems = items.length > 0;
  return {
    items: [...items],
    page: paginationConstraints.defaultPage,
    pageSize: paginationConstraints.defaultPageSize,
    totalItems: items.length,
    totalPages: hasItems ? 1 : 0,
  };
}

/**
 * Renders envelope creation with a deterministic query client.
 *
 * @remarks
 * Retrying remains explicit so tests can inspect recovery behavior.
 *
 * @param listContacts - HTTP-backed application capability under test.
 *
 * @returns The rendered modal and its query provider.
 *
 */
function renderRecipientModal(listContacts: ContactPort["list"]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CreateEnvelopeModal
        listContacts={listContacts}
        onClose={vi.fn()}
        onCreate={vi.fn()}
        workspaceId={WORKSPACE_ID}
      />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

it("loads active workspace contacts and copies a selected email into the form", async () => {
  const listContacts = vi
    .fn<ContactPort["list"]>()
    .mockResolvedValue(createContactCollectionFixture([SAVED_CONTACT]));
  const user = userEvent.setup();
  renderRecipientModal(listContacts);
  await user.click(
    screen.getByRole("button", { name: /Escolha um contato salvo/u }),
  );

  await waitFor(() => {
    expect(listContacts).toHaveBeenCalledWith(
      {
        page: paginationConstraints.defaultPage,
        pageSize: paginationConstraints.defaultPageSize,
        sortBy: "updatedAt",
        sortOrder: paginationConstraints.defaultSortOrder,
        status: ACTIVE_CONTACT_STATUS,
      },
      expect.any(AbortSignal),
    );
  });
  await user.click(
    screen.getByRole("option", {
      name: `${SAVED_CONTACT.name} (${SAVED_CONTACT.email})`,
    }),
  );

  expect(screen.getByLabelText(RECIPIENT_EMAIL_LABEL)).toHaveValue(
    SAVED_CONTACT.email,
  );
});

it("keeps manual email entry available and retries a failed contact request", async () => {
  const listContacts = vi
    .fn<ContactPort["list"]>()
    .mockRejectedValueOnce(new Error("Contact lookup failed."))
    .mockResolvedValueOnce(createContactCollectionFixture([]));
  const user = userEvent.setup();
  renderRecipientModal(listContacts);

  await user.click(
    screen.getByRole("button", { name: /Escolha um contato salvo/u }),
  );
  expect(await screen.findByText(CONTACT_LOOKUP_ERROR)).toBeInTheDocument();
  const recipientEmail = screen.getByLabelText(RECIPIENT_EMAIL_LABEL);
  fireEvent.change(recipientEmail, {
    target: { value: MANUAL_RECIPIENT_EMAIL },
  });
  expect(recipientEmail).toHaveValue(MANUAL_RECIPIENT_EMAIL);

  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  await waitFor(() => {
    expect(listContacts).toHaveBeenCalledTimes(EXPECTED_RETRY_COUNT);
  });
  expect(recipientEmail).toHaveValue(MANUAL_RECIPIENT_EMAIL);
  expect(screen.queryByText(CONTACT_LOOKUP_ERROR)).toBeNull();
});
