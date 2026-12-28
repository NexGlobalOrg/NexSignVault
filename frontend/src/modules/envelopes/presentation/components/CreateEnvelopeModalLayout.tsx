import { Button, Icon, IconButton, TextInput } from "@nex-ui/react";
import {
  useRef,
  type FormEvent,
  type MouseEvent,
  type MutableRefObject,
} from "react";

import type {
  NexSignVaultErrorTranslator,
  NexSignVaultTranslate,
} from "@/i18n/use-nexsignvault-translation.js";
import type { EnvelopeCreateCommand } from "@/modules/envelopes/application/index.js";
import type { RecipientContactPickerState } from "@/modules/envelopes/presentation/components/RecipientContactPicker.js";
import { RecipientField } from "@/modules/envelopes/presentation/components/RecipientField.js";
import { displayFieldError } from "@/modules/envelopes/presentation/forms/display-field-error.js";
import type { useCreateEnvelopeForm } from "@/modules/envelopes/presentation/forms/use-create-envelope-form.js";
import { useSubmissionDismissal } from "@/modules/envelopes/presentation/forms/use-submission-dismissal.js";
import { useDialogFocus } from "@/shared/hooks/use-dialog-focus.js";

/**
 * Represents the creation form controls.
 *
 * @remarks
 * The type is derived from the form hook.
 *
 */
type CreateEnvelopeForm = ReturnType<typeof useCreateEnvelopeForm>;

/**
 * Keeps a focused form field from validating during pointer dismissal.
 *
 * @remarks
 * Keyboard focus and activation remain unchanged.
 *
 * @param event - Mouse press on a dismissal control.
 *
 * @returns Nothing; the browser's pointer focus change is prevented.
 *
 */
function preserveFocusOnDismiss(event: MouseEvent<HTMLElement>): void {
  event.preventDefault();
}

/**
 * Renders the modal header and close control.
 *
 * @remarks
 * The close control has a localized accessible label.
 *
 * @param root0 - Header properties.
 *
 * @param root0.onClose - Modal close callback.
 *
 * @param root0.isSubmitting - Whether closing is unavailable during submission.
 *
 * @param root0.t - Application text translator.
 *
 * @returns The header element.
 *
 */
function ModalHeader({
  isSubmitting,
  onClose,
  t,
}: {
  /**
   * Prevents dismissing an operation that is still in flight.
   *
   * @remarks
   * Dismissal becomes available again if submission fails.
   *
   */
  readonly isSubmitting: boolean;
  /**
   * Callback requesting modal closure.
   *
   * @remarks
   * The parent owns modal visibility.
   *
   */
  readonly onClose: () => void;
  /**
   * Translator for application text.
   *
   * @remarks
   * Labels are resolved in the current language.
   *
   */
  readonly t: NexSignVaultTranslate;
}) {
  return (
    <div className="modal-heading">
      <div className="modal-icon">
        <Icon name="file-plus" size={19} />
      </div>
      <IconButton
        disabled={isSubmitting}
        label={t("common:actions.close")}
        icon="x"
        onMouseDown={preserveFocusOnDismiss}
        onClick={onClose}
      />
    </div>
  );
}

/**
 * Renders the envelope title field and its error.
 *
 * @remarks
 * The input references an alert when an error is present.
 *
 * @param root0 - Field properties.
 *
 * @param root0.form - Creation form controls.
 *
 * @param root0.t - Application text translator.
 *
 * @param root0.translateErrorCode - Error-code translator.
 *
 * @returns The title field elements.
 *
 */
function TitleField({
  form,
  t,
  translateErrorCode,
}: {
  /**
   * Creation form controls and state.
   *
   * @remarks
   * The field and feedback elements read validation state from the form.
   *
   */
  readonly form: CreateEnvelopeForm;
  /**
   * Translator for application text.
   *
   * @remarks
   * Labels are resolved in the current language.
   *
   */
  readonly t: NexSignVaultTranslate;
  /**
   * Translator for validation error codes.
   *
   * @remarks
   * Client-side error messages are translated for display.
   *
   */
  readonly translateErrorCode: NexSignVaultErrorTranslator;
}) {
  const errorMessage = form.formState.errors.title?.message;
  const hasError = errorMessage !== undefined;
  return (
    <>
      <label htmlFor="envelope-title">
        {t("envelopes:envelope.create.titleLabel")}
      </label>
      <TextInput
        aria-describedby={hasError ? "envelope-title-error" : undefined}
        aria-invalid={hasError}
        data-dialog-autofocus=""
        id="envelope-title"
        placeholder={t("envelopes:envelope.create.titlePlaceholder")}
        {...form.register("title")}
      />
      {hasError && (
        <p className="field-error" id="envelope-title-error" role="alert">
          {displayFieldError(
            errorMessage,
            form.formState.errors.title?.type,
            translateErrorCode,
          )}
        </p>
      )}
    </>
  );
}

/**
 * Renders form-level feedback and the mock notice.
 *
 * @remarks
 * A server root error is announced in an alert when present.
 *
 * @param root0 - Feedback properties.
 *
 * @param root0.form - Creation form controls.
 *
 * @returns The feedback elements.
 *
 */
function ModalFeedback({
  form,
}: {
  /**
   * Creation form controls and state.
   *
   * @remarks
   * The field and feedback elements read validation state from the form.
   *
   */
  readonly form: CreateEnvelopeForm;
}) {
  const rootErrorMessage = form.formState.errors.root?.["server"]?.message;
  const hasRootError = rootErrorMessage !== undefined;
  return hasRootError ? (
    <p className="form-error" role="alert">
      {rootErrorMessage}
    </p>
  ) : null;
}

/**
 * Renders cancellation and submission controls.
 *
 * @remarks
 * The submit button exposes its pending state while the form is submitting.
 *
 * @param root0 - Action properties.
 *
 * @param root0.isSubmitting - Whether submission is in progress.
 *
 * @param root0.onClose - Modal close callback.
 *
 * @param root0.t - Application text translator.
 *
 * @returns The action controls.
 *
 */
function ModalActions({
  isSubmitting,
  onClose,
  t,
}: {
  /**
   * Indicates whether submission is in progress.
   *
   * @remarks
   * The submit button is disabled while this value is true.
   *
   */
  readonly isSubmitting: boolean;
  /**
   * Callback requesting modal closure.
   *
   * @remarks
   * The parent owns modal visibility.
   *
   */
  readonly onClose: () => void;
  /**
   * Translator for application text.
   *
   * @remarks
   * Labels are resolved in the current language.
   *
   */
  readonly t: NexSignVaultTranslate;
}) {
  return (
    <div className="modal-actions">
      <Button
        disabled={isSubmitting}
        onMouseDown={preserveFocusOnDismiss}
        onClick={onClose}
        type="button"
        variant="secondary"
      >
        {t("common:actions.cancel")}
      </Button>
      <Button
        loading={isSubmitting}
        loadingLabel={t("envelopes:envelope.create.submitting")}
        type="submit"
        variant="primary"
      >
        {t("envelopes:envelope.create.submit")}{" "}
        <Icon name="arrow-right" size={15} />
      </Button>
    </div>
  );
}

/**
 * Form content values and callbacks.
 *
 * @remarks
 * These props keep the modal form independent from its dialog container.
 *
 */
interface ModalFormContentProps {
  /**
   * Synchronous submission guard shared with the dismissal controls.
   *
   * @remarks
   * Covers validation before the form's pending state is rendered.
   *
   */
  readonly isSubmissionInFlight: MutableRefObject<boolean>;
  /**
   * Contact capability used by the recipient picker.
   *
   * @remarks
   * The form composes this reusable domain-specific selection control.
   *
   */
  readonly contactPicker: RecipientContactPickerState;
  /**
   * Creation form controls and state.
   *
   * @remarks
   * The field and feedback elements read validation state from the form.
   *
   */
  readonly form: CreateEnvelopeForm;
  /**
   * Whether the modal is completing its exit transition.
   *
   * @remarks
   * Submission is blocked while the dialog is closing.
   *
   */
  readonly isClosing: boolean;
  /**
   * Callback requesting modal closure.
   *
   * @remarks
   * The parent owns modal visibility.
   *
   */
  readonly onClose: () => void;
  /**
   * Callback handling a validated command.
   *
   * @remarks
   * The form invokes it through react-hook-form submission.
   *
   */
  readonly onSubmit: (request: EnvelopeCreateCommand) => Promise<void>;
  /**
   * Translator for application text.
   *
   * @remarks
   * Labels are resolved in the current language.
   *
   */
  readonly t: NexSignVaultTranslate;
  /**
   * Translator for validation error codes.
   *
   * @remarks
   * Client-side error messages are translated for display.
   *
   */
  readonly translateErrorCode: NexSignVaultErrorTranslator;
}

/**
 * Renders the envelope creation form content.
 *
 * @remarks
 * Submission is delegated through react-hook-form validation.
 *
 * @param root0 - Form content properties.
 *
 * @param root0.form - Creation form controls.
 *
 * @param root0.contactPicker - Contact lookup capability for the recipient picker.
 *
 * @param root0.onClose - Modal close callback.
 *
 * @param root0.onSubmit - Validated submission callback.
 *
 * @param root0.isClosing - Whether the dialog is completing its exit.
 *
 * @param root0.isSubmissionInFlight - Shared synchronous submission guard.
 *
 * @param root0.t - Application text translator.
 *
 * @param root0.translateErrorCode - Error-code translator.
 *
 * @returns The form content elements.
 *
 */
function ModalFormContent({
  contactPicker,
  form,
  isClosing,
  isSubmissionInFlight,
  onClose,
  onSubmit,
  t,
  translateErrorCode,
}: ModalFormContentProps) {
  /**
   * Validates and submits at most one create request at a time.
   *
   * @remarks
   * The synchronous guard also covers repeated form events before React has
   * rendered the submitting state. It is released after validation or submit.
   *
   * @param event - Form submission initiated by an action or keyboard.
   *
   * @returns Nothing; the form handler processes the current submission.
   *
   */
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    const shouldBlockSubmission = isClosing || isSubmissionInFlight.current;
    if (shouldBlockSubmission) {
      event.preventDefault();
      return;
    }

    isSubmissionInFlight.current = true;
    void form
      .handleSubmit(onSubmit)(event)
      .finally(() => {
        isSubmissionInFlight.current = false;
      });
  }

  return (
    <>
      <p className="eyebrow">{t("envelopes:envelope.create.eyebrow")}</p>
      <h2 id="new-envelope-title">{t("envelopes:envelope.create.title")}</h2>
      <p className="modal-intro">
        {t("envelopes:envelope.create.description")}
      </p>
      <form noValidate onSubmit={handleSubmit}>
        <TitleField form={form} t={t} translateErrorCode={translateErrorCode} />
        <RecipientField
          contactPicker={contactPicker}
          form={form}
          t={t}
          translateErrorCode={translateErrorCode}
        />
        <ModalFeedback form={form} />
        <ModalActions
          isSubmitting={form.formState.isSubmitting}
          onClose={onClose}
          t={t}
        />
      </form>
    </>
  );
}

/**
 * Handles a mouse press on the modal backdrop.
 *
 * @remarks
 * Only a press targeting the backdrop itself requests closure.
 *
 * @param event - React mouse event from the backdrop.
 *
 * @param onClose - Callback requesting modal closure.
 *
 * @returns Nothing; the close callback may be invoked.
 *
 */
function handleBackdropMouseDown(
  event: MouseEvent<HTMLDivElement>,
  onClose: () => void,
): void {
  const isBackdropClick = event.target === event.currentTarget;

  if (isBackdropClick) {
    event.preventDefault();
    onClose();
  }
}

/**
 * Renders the envelope creation dialog.
 *
 * @remarks
 * Backdrop clicks request closure only when the backdrop itself is targeted.
 *
 * @param root0 - Modal layout properties.
 *
 * @param root0.form - Creation form controls.
 *
 * @param root0.contactPicker - Contact lookup capability for the recipient picker.
 *
 * @param root0.onClose - Modal close callback.
 *
 * @param root0.onSubmit - Validated submission callback.
 *
 * @param root0.isClosing - Whether the dialog is completing its exit.
 *
 * @param root0.t - Application text translator.
 *
 * @param root0.translateErrorCode - Error-code translator.
 *
 * @returns The dialog and backdrop elements.
 *
 */
export function CreateEnvelopeModalLayout({
  contactPicker,
  form,
  isClosing,
  onClose,
  onSubmit,
  t,
  translateErrorCode,
}: Omit<ModalFormContentProps, "isSubmissionInFlight">) {
  const dialogRef = useRef<HTMLElement>(null);
  const { isSubmissionInFlight, requestClose } =
    useSubmissionDismissal(onClose);
  useDialogFocus(dialogRef, requestClose);

  const modalFormProps = {
    contactPicker,
    form,
    isClosing,
    isSubmissionInFlight,
    onClose: requestClose,
    onSubmit,
    t,
    translateErrorCode,
  };
  const headerProps = {
    isSubmitting: form.formState.isSubmitting,
    onClose: requestClose,
    t,
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        handleBackdropMouseDown(event, requestClose);
      }}
      role="presentation"
    >
      <section
        aria-labelledby="new-envelope-title"
        aria-modal="true"
        className="modal"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <ModalHeader {...headerProps} />
        <ModalFormContent {...modalFormProps} />
      </section>
    </div>
  );
}
