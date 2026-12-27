import { TextInput } from "@nex-ui/react";

import type {
  NexSignVaultErrorTranslator,
  NexSignVaultTranslate,
} from "@/i18n/use-nexsignvault-translation.js";
import {
  RecipientContactPicker,
  type RecipientContactPickerState,
} from "@/modules/envelopes/presentation/components/RecipientContactPicker.js";
import { displayFieldError } from "@/modules/envelopes/presentation/forms/display-field-error.js";
import type { useCreateEnvelopeForm } from "@/modules/envelopes/presentation/forms/use-create-envelope-form.js";

/**
 * Derives recipient form state from the canonical form hook.
 *
 * @remarks The field preserves validation and manual email editing behavior.
 *
 */
type CreateEnvelopeForm = ReturnType<typeof useCreateEnvelopeForm>;

/**
 * Localized and controlled inputs needed to render the envelope recipient.
 *
 * @remarks The selected saved contact only updates the editable email field.
 *
 */
interface RecipientFieldProps {
  /**
   * Form controls and current recipient validation state.
   *
   * @remarks The email remains user-editable after selecting a contact.
   *
   */
  readonly form: CreateEnvelopeForm;
  /**
   * Contact capability for the paginated recipient picker.
   *
   * @remarks Contact lookup errors do not block manual recipient entry.
   *
   */
  readonly contactPicker: RecipientContactPickerState;
  /**
   * Current locale's application text translator.
   *
   * @remarks Labels and placeholders remain localized.
   *
   */
  readonly t: NexSignVaultTranslate;
  /**
   * Translator for client-side validation error codes.
   *
   * @remarks Server validation messages are already localized.
   *
   */
  readonly translateErrorCode: NexSignVaultErrorTranslator;
}

/**
 * Renders saved-contact selection alongside the editable recipient address.
 *
 * @remarks The picker writes the selected address into the ordinary form field.
 *
 * @param props - Form, query state, and localized error behavior.
 *
 * @param props.contactPicker - Contact lookup capability for the recipient picker.
 *
 * @param props.form - Controlled envelope creation fields and validation state.
 *
 * @param props.t - Translator for labels and placeholders.
 *
 * @param props.translateErrorCode - Converts client validation codes to text.
 *
 * @returns The contact picker, email input, and optional validation feedback.
 *
 */
export function RecipientField({
  contactPicker,
  form,
  t,
  translateErrorCode,
}: RecipientFieldProps) {
  const errorMessage = form.formState.errors.recipientEmail?.message;
  const hasError = errorMessage !== undefined;
  const recipientEmail = form.watch("recipientEmail");

  return (
    <>
      <RecipientContactPicker
        {...contactPicker}
        onRecipientEmailChange={(email) => {
          form.setValue("recipientEmail", email, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
          });
        }}
        recipientEmail={recipientEmail}
        t={t}
      />
      <label htmlFor="recipient-email">
        {t("envelopes:envelope.create.recipientEmailLabel")}
      </label>
      <TextInput
        aria-describedby={hasError ? "recipient-email-error" : undefined}
        aria-invalid={hasError}
        id="recipient-email"
        placeholder={t("envelopes:envelope.create.recipientEmailPlaceholder")}
        type="email"
        {...form.register("recipientEmail")}
      />
      {hasError && (
        <p className="field-error" id="recipient-email-error" role="alert">
          {displayFieldError(
            errorMessage,
            form.formState.errors.recipientEmail?.type,
            translateErrorCode,
          )}
        </p>
      )}
    </>
  );
}
