import { Button, Select } from "@nex-ui/react";

import type { Contact } from "@nexsignvault/validation/contacts";

import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Contact-query state supplied to envelope recipient presentation.
 *
 * @remarks
 * The application form retains manual email entry independently of this query.
 *
 */
export interface RecipientContactPickerState {
  /**
   * Active contacts returned by the workspace contact port.
   *
   * @remarks The collection is already validated by its HTTP adapter.
   *
   */
  readonly contacts: readonly Contact[];
  /**
   * Whether the initial recipient contact query is pending.
   *
   * @remarks The Select owns its contextual loading feedback.
   *
   */
  readonly isContactsPending: boolean;
  /**
   * Whether the latest contact request failed.
   *
   * @remarks Failure does not prevent manual recipient email entry.
   *
   */
  readonly hasContactsError: boolean;
  /**
   * Whether a contact retry or refresh is in progress.
   *
   * @remarks The retry action remains disabled while the request is active.
   *
   */
  readonly isRetryingContacts: boolean;
  /**
   * Retries the active contact collection request.
   *
   * @remarks The query runner supplies cancellation and workspace scope.
   *
   */
  readonly onRetryContacts: () => void;
}

/**
 * Describes the controlled contact selection and localized copy.
 *
 * @remarks The selected contact only proposes an email for the editable field.
 *
 */
interface RecipientContactPickerProps extends RecipientContactPickerState {
  /**
   * Current manually editable recipient address.
   *
   * @remarks A matching address displays its saved contact as selected.
   *
   */
  readonly recipientEmail: string;
  /**
   * Writes a selected contact's address into the recipient form field.
   *
   * @remarks Unknown and empty selection values leave manual input unchanged.
   *
   */
  readonly onRecipientEmailChange: (email: string) => void;
  /**
   * Current locale's message resolver.
   *
   * @remarks All picker feedback remains part of application translations.
   *
   */
  readonly t: NexSignVaultTranslate;
}

/**
 * Renders the recoverable contact lookup error and retry action.
 *
 * @remarks The error is localized and does not disable manual email entry.
 *
 * @param props - Query state, retry action, and localized copy.
 *
 * @param props.hasContactsError - Whether the latest contact request failed.
 *
 * @param props.isRetryingContacts - Whether a retry remains active.
 *
 * @param props.onRetryContacts - Callback for retrying the request.
 *
 * @param props.t - Translator for the current locale.
 *
 * @returns The contact lookup error feedback, or no content.
 *
 */
function ContactLookupFeedback({
  hasContactsError,
  isRetryingContacts,
  onRetryContacts,
  t,
}: RecipientContactPickerProps) {
  const shouldShowError = hasContactsError;

  if (!shouldShowError) {
    return null;
  }

  return (
    <div className="contact-picker-error" role="alert">
      <span>{t("envelopes:envelope.create.recipientContactsError")}</span>
      <Button
        disabled={isRetryingContacts}
        loading={isRetryingContacts}
        loadingLabel={t("envelopes:envelope.create.retryingContacts")}
        onClick={onRetryContacts}
        size="sm"
        type="button"
        variant="ghost"
      >
        {t("common:actions.retry")}
      </Button>
    </div>
  );
}

/**
 * Selects an active contact and copies its address into the form.
 *
 * @remarks
 * The email field remains editable and is never replaced by a display-only
 * contact value.
 *
 * @param props - Workspace contact results, recipient value, and localized copy.
 *
 * @returns A labelled picker with contextual loading and retry feedback.
 *
 */
export function RecipientContactPicker(props: RecipientContactPickerProps) {
  const {
    contacts,
    isContactsPending,
    recipientEmail,
    onRecipientEmailChange,
    t,
  } = props;
  const matchingContact = contacts.find(
    (contact) => contact.email === recipientEmail,
  );
  const selectedContactId = matchingContact?.id ?? "";

  /**
   * Resolves the selected contact before updating the editable email field.
   *
   * @remarks Unknown ids do not overwrite a manually entered address.
   *
   * @param contactId - Contact option selected by the user.
   *
   * @returns Nothing; a matching email is forwarded to the form.
   *
   */
  function selectRecipientContact(contactId: string): void {
    const contact = contacts.find((item) => item.id === contactId);
    const hasMatchingContact = contact !== undefined;
    if (hasMatchingContact) {
      onRecipientEmailChange(contact.email);
    }
  }

  return (
    <>
      <Select
        className="recipient-contact-select"
        emptyMessage={t("envelopes:envelope.create.noRecipientContacts")}
        id="recipient-contact"
        label={t("envelopes:envelope.create.chooseRecipientContact")}
        loading={isContactsPending}
        loadingMessage={t("envelopes:envelope.create.loadingRecipientContacts")}
        onValueChange={selectRecipientContact}
        options={contacts.map((contact) => ({
          label: `${contact.name} (${contact.email})`,
          value: contact.id,
        }))}
        placeholder={t("envelopes:envelope.create.recipientContactPlaceholder")}
        value={selectedContactId}
      />
      <ContactLookupFeedback {...props} />
    </>
  );
}
