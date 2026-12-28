import {
  AsyncSelect,
  type AsyncSelectLoadRequest,
  type AsyncSelectOption,
  type AsyncSelectPage,
} from "@nex-ui/react";
import { useEffect, useRef, useState } from "react";

import { paginationConstraints } from "@nexsignvault/contracts";
import type { Contact } from "@nexsignvault/validation/contacts";

import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/index.js";

/**
 * Contact capability supplied to envelope recipient presentation.
 *
 * @remarks
 * The application form retains manual email entry independently of contact
 * loading; the picker uses the existing paginated contact port.
 *
 */
export interface RecipientContactPickerState {
  /**
   * Lists contacts through the standardized paginated workspace capability.
   *
   * @remarks
   * The picker calls this callback with server-side search, filter, sort and
   * page parameters instead of downloading the complete collection.
   *
   */
  readonly listContacts: ContactPort["list"];
}

/**
 * Describes the controlled contact selection and localized copy.
 *
 * @remarks
 * The selected contact only proposes an email for the editable field.
 *
 */
interface RecipientContactPickerProps extends RecipientContactPickerState {
  /**
   * Current manually editable recipient address.
   *
   * @remarks
   * A matching selected contact keeps its saved display metadata.
   *
   */
  readonly recipientEmail: string;
  /**
   * Writes a selected contact's address into the recipient form field.
   *
   * @remarks
   * Unknown and empty selection values leave manual input unchanged.
   *
   */
  readonly onRecipientEmailChange: (email: string) => void;
  /**
   * Current locale's message resolver.
   *
   * @remarks
   * All picker feedback remains part of application translations.
   *
   */
  readonly t: NexSignVaultTranslate;
}

/**
 * Selected contact metadata retained across changing search result pages.
 *
 * @remarks
 * Retaining this snapshot keeps the chosen option visible when later pages no
 * longer contain the selected contact.
 *
 */
interface SelectedContact {
  /**
   * Stable contact identifier used as the select value.
   *
   * @remarks
   * It is reported to the form when the user selects the option.
   *
   */
  readonly id: string;
  /**
   * Address copied into the editable recipient field.
   *
   * @remarks
   * The selected option remains displayed only while this matches the field.
   *
   */
  readonly email: string;
  /**
   * Localized option label shown in the trigger.
   *
   * @remarks
   * It combines the saved contact name and address.
   *
   */
  readonly label: string;
  /**
   * Optional company description shown beneath the option label.
   *
   * @remarks
   * Empty companies omit this optional field.
   *
   */
  readonly description?: string;
}

/**
 * Maps one contact to an AsyncSelect option.
 *
 * @remarks
 * A nonempty company becomes the optional second option line.
 *
 * @param contact - Validated contact record returned by the API.
 *
 * @returns An option with a stable id value and combined name/email label.
 *
 */
function toContactOption(contact: Contact): AsyncSelectOption {
  const hasCompany = contact.company.length > 0;
  return {
    label: `${contact.name} (${contact.email})`,
    value: contact.id,
    ...(hasCompany ? { description: contact.company } : {}),
  };
}

/**
 * Builds the standardized paginated query for active contact selection.
 *
 * @remarks
 * Only trimmed nonempty search text is sent to the contact list port.
 *
 * @param request - Search, page, page size and cancellation signal from the
 * select control.
 *
 * @returns A validated-shape contact list query for the existing port.
 *
 */
function createContactSelectionQuery(request: AsyncSelectLoadRequest) {
  const searchText = request.search.trim();
  const hasSearchText = searchText.length > 0;
  return {
    page: request.page,
    pageSize: request.pageSize,
    sortBy: "updatedAt" as const,
    sortOrder: paginationConstraints.defaultSortOrder,
    status: "active" as const,
    ...(hasSearchText ? { search: searchText } : {}),
  };
}

/**
 * Converts a validated contact into retained selection metadata.
 *
 * @remarks
 * The optional company description is included only when the option has one.
 *
 * @param contact - Validated contact record returned by the API.
 *
 * @returns Selected-contact metadata displayed by the picker.
 *
 */
function toSelectedContact(contact: Contact): SelectedContact {
  const option = toContactOption(contact);
  const description = option.description;
  const hasDescription = description !== undefined;
  const selectedContact = {
    id: contact.id,
    email: contact.email,
    label: option.label,
  };
  if (!hasDescription) {
    return selectedContact;
  }
  return { ...selectedContact, description };
}

/**
 * Converts the retained selection into the current select option value.
 *
 * @remarks
 * A missing selection produces a null option so the trigger stays empty.
 *
 * @param selectedContact - Retained selection, or null when none is active.
 *
 * @returns The selected option, or null without a retained selection.
 *
 */
function toSelectedOption(
  selectedContact: SelectedContact | null,
): AsyncSelectOption | null {
  if (selectedContact === null) {
    return null;
  }
  const description = selectedContact.description;
  const hasDescription = description !== undefined;
  const selectedOption = {
    label: selectedContact.label,
    value: selectedContact.id,
  };
  if (!hasDescription) {
    return selectedOption;
  }
  return { ...selectedOption, description };
}

/**
 * Creates the paginated contact loader used by the async select control.
 *
 * @remarks
 * Loaded contacts are remembered by id so a selection from an earlier page can
 * still be resolved after the search results change.
 *
 * @param listContacts - Paginated workspace contact capability.
 *
 * @param contactsById - Mutable map retaining loaded contacts by identifier.
 *
 * @returns A loader resolving one page of selectable contact options.
 *
 */
function createContactPageLoader(
  listContacts: ContactPort["list"],
  contactsById: Map<string, Contact>,
) {
  return async (request: AsyncSelectLoadRequest): Promise<AsyncSelectPage> => {
    const collection = await listContacts(
      createContactSelectionQuery(request),
      request.signal,
    );
    for (const contact of collection.items) {
      contactsById.set(contact.id, contact);
    }
    return {
      options: collection.items.map(toContactOption),
      page: collection.page,
      totalPages: collection.totalPages,
    };
  };
}

/**
 * Retains the selected contact and clears it when the email field diverges.
 *
 * @remarks
 * The retained snapshot keeps the selected option visible across page changes
 * while leaving manually edited addresses authoritative.
 *
 * @param recipientEmail - Current manually editable recipient address.
 *
 * @returns The retained selected contact and its state setter.
 *
 */
function useRetainedContact(recipientEmail: string) {
  const [selectedContact, setSelectedContact] =
    useState<SelectedContact | null>(null);
  useEffect(() => {
    const isSelectionStale =
      selectedContact !== null && selectedContact.email !== recipientEmail;
    if (isSelectionStale) {
      setSelectedContact(null);
    }
  }, [recipientEmail, selectedContact]);
  return { selectedContact, setSelectedContact };
}

/**
 * Selects an active contact through server search and paginated loading.
 *
 * @remarks
 * Search, sorting and pagination are performed by the existing HTTP port. The
 * email field remains editable and is never replaced by a display-only value;
 * the selected contact metadata is preserved when later searches no longer
 * include it in the loaded page.
 *
 * @param props - Workspace contact capability, recipient value, and localized copy.
 *
 * @returns An async searchable picker consistent with Nex UI states.
 *
 */
export function RecipientContactPicker(props: RecipientContactPickerProps) {
  const { listContacts, recipientEmail, onRecipientEmailChange, t } = props;
  const contactsByIdRef = useRef(new Map<string, Contact>());
  const { selectedContact, setSelectedContact } =
    useRetainedContact(recipientEmail);
  const loadContactPage = createContactPageLoader(
    listContacts,
    contactsByIdRef.current,
  );
  const selectedOption = toSelectedOption(selectedContact);
  const selectedValue = selectedOption?.value ?? "";

  /**
   * Resolves the selected contact before updating the editable email field.
   *
   * @remarks
   * Unknown ids leave the retained selection and editable field unchanged.
   *
   * @param contactId - Contact option selected by the user.
   *
   * @returns Nothing; a matching email is forwarded to the form.
   *
   */
  function selectRecipientContact(contactId: string): void {
    const contact = contactsByIdRef.current.get(contactId);
    const hasMatchingContact = contact !== undefined;
    if (!hasMatchingContact) {
      return;
    }
    setSelectedContact(toSelectedContact(contact));
    onRecipientEmailChange(contact.email);
  }

  return (
    <AsyncSelect
      className="recipient-contact-select"
      emptyMessage={t("envelopes:envelope.create.noRecipientContacts")}
      id="recipient-contact"
      label={t("envelopes:envelope.create.chooseRecipientContact")}
      loadingMessage={t("envelopes:envelope.create.loadingRecipientContacts")}
      loadingMoreMessage={t(
        "envelopes:envelope.create.loadingMoreRecipientContacts",
      )}
      loadErrorMessage={t("envelopes:envelope.create.recipientContactsError")}
      loadOptions={loadContactPage}
      onValueChange={selectRecipientContact}
      pageSize={paginationConstraints.defaultPageSize}
      placeholder={t("envelopes:envelope.create.recipientContactPlaceholder")}
      retryLabel={t("common:actions.retry")}
      searchClearLabel={t("common:app.clearSearch")}
      searchLabel={t("envelopes:envelope.create.searchRecipientContacts")}
      searchPlaceholder={t(
        "envelopes:envelope.create.searchRecipientContactsPlaceholder",
      )}
      selectedOption={selectedOption}
      value={selectedValue}
    />
  );
}
