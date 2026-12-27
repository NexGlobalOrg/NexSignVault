import { Button, Dialog, TextInput } from "@nex-ui/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";

import { createContactSchema } from "@nexsignvault/validation/contacts";
import type { Contact } from "@nexsignvault/validation/contacts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import type { ContactCollectionState } from "@/modules/contacts/presentation/use-contact-collection.js";
import type { ContactEditState } from "@/modules/contacts/presentation/use-contact-edit.js";

/**
 * Field validation flags rendered as associated form errors.
 *
 * @remarks
 * Each flag corresponds to one editable contact field.
 *
 */
interface ContactFieldErrors {
  /**
   * Whether the current name violates the contact name contract.
   *
   * @remarks
   * The name requires non-whitespace content within the configured limit.
   *
   */
  readonly name: boolean;
  /**
   * Whether the current email violates the contact email contract.
   *
   * @remarks
   * The email must be a valid address within the configured limit.
   *
   */
  readonly email: boolean;
  /**
   * Whether the current company violates the company length contract.
   *
   * @remarks
   * Company may be empty but cannot exceed the configured limit.
   *
   */
  readonly company: boolean;
}

/**
 * Identifies one editable contact field for error clearing.
 *
 * @remarks
 * Keys mirror the field error flags.
 *
 */
type ContactFieldName = keyof ContactFieldErrors;

/**
 * Initial field error state for a newly opened dialog.
 *
 * @remarks
 * Reused for resetting errors when the dialog opens.
 *
 */
const emptyContactFieldErrors: ContactFieldErrors = {
  name: false,
  email: false,
  company: false,
};

/**
 * Visual and validation key configuration for each editable contact field.
 *
 * @remarks
 * Definition order controls the rendered field order.
 *
 */
const contactFieldConfig = [
  {
    field: "name",
    label: "secondary:contacts.name",
    error: "secondary:contacts.invalidName",
  },
  {
    field: "email",
    label: "secondary:contacts.email",
    error: "secondary:contacts.invalidEmail",
  },
  {
    field: "company",
    label: "secondary:contacts.company",
    error: "secondary:contacts.invalidCompany",
  },
] as const;

/**
 * Inputs for the dedicated contact editing dialog.
 *
 * @remarks
 * The grid owns the selected contact and shared editor state.
 *
 */
interface ContactEditDialogProps {
  /**
   * Contact being edited.
   *
   * @remarks
   * Field values are initialized from this record by the editor hook.
   *
   */
  readonly item: Contact;
  /**
   * Whether the dialog is currently visible.
   *
   * @remarks
   * Closing retains the record until the dialog finishes its exit motion.
   *
   */
  readonly open: boolean;
  /**
   * Workspace contact operations.
   *
   * @remarks Updates use the application port.
   *
   */
  readonly contacts: ContactPort;
  /**
   * Collection mutation runner.
   *
   * @remarks The runner reports failures and refreshes the collection.
   *
   */
  readonly act: ContactCollectionState["act"];
  /**
   * Shared contact editing state.
   *
   * @remarks Field values and pending state are owned by the grid.
   *
   */
  readonly edit: ContactEditState;
}

/**
 * Computes field errors from the current contact editor values.
 *
 * @remarks
 * Validation reuses the shared contact create schema field contracts.
 *
 * @param edit - Current contact editor state.
 *
 * @returns Field error flags for the current values.
 *
 */
function getContactFieldErrors(edit: ContactEditState): ContactFieldErrors {
  return {
    name: !createContactSchema.shape.name.safeParse(edit.name).success,
    email: !createContactSchema.shape.email.safeParse(edit.email).success,
    company: !createContactSchema.shape.company.safeParse(edit.company).success,
  };
}

/**
 * Clears one field error after the user edits that field.
 *
 * @remarks
 * Any previous save failure message is also dismissed.
 *
 * @param field - Field whose error should be cleared.
 *
 * @param setFieldErrors - Field error state setter.
 *
 * @param setIsSaveFailed - Save failure state setter.
 *
 * @returns Nothing; updates form error state.
 *
 */
function clearContactFieldError(
  field: ContactFieldName,
  setFieldErrors: Dispatch<SetStateAction<ContactFieldErrors>>,
  setIsSaveFailed: (isSaveFailed: boolean) => void,
): void {
  setFieldErrors((previous) => ({ ...previous, [field]: false }));
  setIsSaveFailed(false);
}

/**
 * Submits validated contact changes through the shared mutation runner.
 *
 * @remarks
 * Invalid fields or request failures keep the dialog open.
 *
 * @param props - Contact dialog props with operations and editor state.
 *
 * @param setFieldErrors - Field error state setter.
 *
 * @param setIsSaveFailed - Save failure state setter.
 *
 * @returns Nothing; validation or the pending action updates state.
 *
 */
function submitContactEdit(
  props: ContactEditDialogProps,
  setFieldErrors: (errors: ContactFieldErrors) => void,
  setIsSaveFailed: (isSaveFailed: boolean) => void,
): void {
  const { act, contacts, edit, item } = props;
  const nextErrors = getContactFieldErrors(edit);
  setFieldErrors(nextErrors);
  const isValid = !nextErrors.name && !nextErrors.email && !nextErrors.company;
  if (!isValid) return;
  setIsSaveFailed(false);
  void edit.action.run("save", async () => {
    const wasSaved = await act((signal) =>
      contacts.update(
        item.id,
        { name: edit.name, email: edit.email, company: edit.company },
        signal,
      ),
    );
    if (wasSaved) {
      edit.setEditingId(null);
    } else {
      setIsSaveFailed(true);
    }
  });
}

/**
 * Owns validation, save, dirty-state and close behavior for contact editing.
 *
 * @remarks
 * The hook keeps dialog lifecycle logic separate from field presentation.
 *
 * @param props - Selected contact, dialog state, editor state and operations.
 *
 * @returns Dialog derived state, references and callbacks.
 *
 */
function useContactEditDialog(props: ContactEditDialogProps) {
  const { edit, item, open: isOpen } = props;
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>(
    emptyContactFieldErrors,
  );
  const [isSaveFailed, setIsSaveFailed] = useState(false);
  const isPending = edit.action.pending !== null;
  const hasChanges =
    edit.name !== item.name ||
    edit.email !== item.email ||
    edit.company !== item.company;
  const formId = `contact-edit-form-${item.id}`;

  useEffect(() => {
    if (isOpen) {
      setFieldErrors(emptyContactFieldErrors);
      setIsSaveFailed(false);
    }
  }, [isOpen, item.id]);

  return {
    clearFieldError: (field: ContactFieldName) => {
      clearContactFieldError(field, setFieldErrors, setIsSaveFailed);
    },
    closeDialog: () => {
      edit.setEditingId(null);
    },
    fieldErrors,
    formId,
    hasChanges,
    isPending,
    isSaveFailed,
    nameInputRef,
    saveContact: () => {
      submitContactEdit(props, setFieldErrors, setIsSaveFailed);
    },
  };
}

/**
 * Inputs for one labelled contact editing field.
 *
 * @remarks
 * The field associates its validation message with the text input.
 *
 */
interface ContactEditFieldProps {
  /**
   * Visible field label.
   *
   * @remarks
   * The label supplies the input accessible name.
   *
   */
  readonly label: string;
  /**
   * Current input value.
   *
   * @remarks
   * The dialog owns the value.
   *
   */
  readonly value: string;
  /**
   * Localized validation message, when invalid.
   *
   * @remarks
   * The message is associated through `aria-describedby`.
   *
   */
  readonly errorMessage?: string | undefined;
  /**
   * Stable id used for the validation message.
   *
   * @remarks
   * It links the input and error text.
   *
   */
  readonly errorId: string;
  /**
   * Whether editing is disabled while saving.
   *
   * @remarks
   * Pending saves disable field editing.
   *
   */
  readonly disabled: boolean;
  /**
   * Optional input ref for initial focus.
   *
   * @remarks
   * The name field uses the dialog initial focus reference.
   *
   */
  readonly inputRef?: RefObject<HTMLInputElement> | undefined;
  /**
   * Reports edits to the owning dialog.
   *
   * @remarks
   * The dialog updates its editor state and clears errors.
   *
   */
  readonly onChange: (value: string) => void;
}

/**
 * Renders a labelled text input with associated validation feedback.
 *
 * @remarks
 * The dialog supplies the editing state and callbacks.
 *
 * @param props - Field label, value, error input and editing state.
 *
 * @returns A labelled text input and optional error message.
 *
 */
function ContactEditField(props: ContactEditFieldProps) {
  const hasError = props.errorMessage !== undefined;
  return (
    <>
      <label className="workspace-form-field">
        <span>{props.label}</span>
        <TextInput
          aria-describedby={hasError ? props.errorId : undefined}
          disabled={props.disabled}
          invalid={hasError}
          ref={props.inputRef}
          value={props.value}
          onChange={(event) => {
            props.onChange(event.currentTarget.value);
          }}
        />
      </label>
      {hasError ? (
        <p id={props.errorId} role="alert">
          {props.errorMessage}
        </p>
      ) : null}
    </>
  );
}

/**
 * Inputs for the contact editing form fields.
 *
 * @remarks
 * The dialog supplies the editor state, errors, and callbacks.
 *
 */
interface ContactEditDialogFieldsProps {
  /**
   * Current contact editor state.
   *
   * @remarks
   * Field values and setters come from this state.
   *
   */
  readonly edit: ContactEditState;
  /**
   * Current validation flags.
   *
   * @remarks
   * Each flag selects an associated error message.
   *
   */
  readonly fieldErrors: ContactFieldErrors;
  /**
   * Whether the request is pending.
   *
   * @remarks
   * Pending requests disable the fields.
   *
   */
  readonly isPending: boolean;
  /**
   * Reference to the name input for initial focus.
   *
   * @remarks
   * Forwarded to the first field.
   *
   */
  readonly nameInputRef: RefObject<HTMLInputElement>;
  /**
   * Reports a changed field to clear its error.
   *
   * @remarks
   * The dialog owns error state.
   *
   */
  readonly onFieldEdited: (field: ContactFieldName) => void;
  /**
   * Reports form submission.
   *
   * @remarks
   * The dialog validates and saves the current values.
   *
   */
  readonly onSubmit: () => void;
}

/**
 * Builds validated field props for the contact editor.
 *
 * @remarks
 * Field labels and error messages are localized by the caller's translator.
 *
 * @param props - Contact dialog field inputs and callbacks.
 *
 * @param generatedId - Stable dialog id prefix for error associations.
 *
 * @param t - Translator for field labels and error messages.
 *
 * @returns Field props for each editable contact field.
 *
 */
function createContactEditFieldList(
  props: ContactEditDialogFieldsProps,
  generatedId: string,
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
): readonly Omit<ContactEditFieldProps, "disabled">[] {
  const { edit, fieldErrors, onFieldEdited } = props;
  const setters = {
    name: edit.setName,
    email: edit.setEmail,
    company: edit.setCompany,
  };
  return contactFieldConfig.map(({ field, label, error }) => {
    const hasError = fieldErrors[field];
    const isNameField = field === "name";
    return {
      errorId: `${generatedId}-${field}-error`,
      errorMessage: hasError ? t(error) : undefined,
      ...(isNameField ? { inputRef: props.nameInputRef } : {}),
      label: t(label),
      onChange: (value: string) => {
        setters[field](value);
        onFieldEdited(field);
      },
      value: edit[field],
    };
  });
}

/**
 * Renders the contact editing form with labelled validated fields.
 *
 * @remarks
 * The dialog supplies the editing state and callbacks.
 *
 * @param props - Editor state, errors, reference and submission callback.
 *
 * @returns The labelled contact editing form.
 *
 */
function ContactEditDialogFields(props: ContactEditDialogFieldsProps) {
  const { t } = useNexSignVaultTranslation();
  const generatedId = useId();
  const fields = createContactEditFieldList(props, generatedId, t);
  return (
    <form
      className="workspace-collection-form"
      id={`contact-edit-form-${props.edit.editingId ?? "active"}`}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        props.onSubmit();
      }}
    >
      {fields.map((field) => (
        <ContactEditField
          key={field.errorId}
          disabled={props.isPending}
          {...field}
        />
      ))}
    </form>
  );
}

/**
 * Inputs for the contact editing dialog footer actions.
 *
 * @remarks
 * Cancel precedes the trailing primary save action.
 *
 */
interface ContactEditDialogActionsProps {
  /**
   * Whether saving is pending.
   *
   * @remarks
   * Pending saves disable both actions.
   *
   */
  readonly disabled: boolean;
  /**
   * Form identifier targeted by the submit button.
   *
   * @remarks
   * The footer sits outside the form element.
   *
   */
  readonly formId: string;
  /**
   * Closes and discards edits.
   *
   * @remarks
   * The dialog owns editing state.
   *
   */
  readonly onCancel: () => void;
  /**
   * Localized cancel label.
   *
   * @remarks
   * Supplied by the dialog translator.
   *
   */
  readonly cancelLabel: string;
  /**
   * Localized save label.
   *
   * @remarks
   * Supplied by the dialog translator.
   *
   */
  readonly saveLabel: string;
  /**
   * Localized pending save status label.
   *
   * @remarks
   * Announced while saving.
   *
   */
  readonly savingLabel: string;
}

/**
 * Renders the dialog footer cancel and save actions.
 *
 * @remarks
 * The dialog supplies the editing state and callbacks.
 *
 * @param props - Pending state, form id, labels and callbacks.
 *
 * @returns The footer action controls.
 *
 */
function ContactEditDialogActions(props: ContactEditDialogActionsProps) {
  return (
    <>
      <Button
        disabled={props.disabled}
        onClick={props.onCancel}
        type="button"
        variant="ghost"
      >
        {props.cancelLabel}
      </Button>
      <Button
        disabled={props.disabled}
        form={props.formId}
        loading={props.disabled}
        loadingLabel={props.savingLabel}
        type="submit"
        variant="primary"
      >
        {props.saveLabel}
      </Button>
    </>
  );
}

/**
 * Renders the dedicated dialog for editing one workspace contact.
 *
 * @remarks
 * Current values populate the form, dirty changes block accidental dismissal,
 * validation errors render inside the form, and failed saves keep the dialog
 * open.
 *
 * @param props - Selected contact, dialog state, editor state and operations.
 *
 * @param props.act - Collection mutation runner.
 *
 * @param props.contacts - Workspace contact operations.
 *
 * @param props.edit - Shared contact editing state.
 *
 * @param props.item - Contact being edited.
 *
 * @param props.open - Whether the dialog is visible.
 *
 * @returns A modal contact editing dialog.
 *
 */
export function ContactEditDialog(props: ContactEditDialogProps) {
  const { t } = useNexSignVaultTranslation();
  const dialog = useContactEditDialog(props);
  const isCloseDisabled = dialog.isPending || dialog.hasChanges;
  const isDismissEnabled = !isCloseDisabled;
  const isSaveFailed = dialog.isSaveFailed;
  return (
    <Dialog
      closeDisabled={isCloseDisabled}
      closeLabel={t("common:actions.close")}
      closeOnBackdrop={isDismissEnabled}
      closeOnEscape={isDismissEnabled}
      description={t("secondary:contacts.editDialogDescription")}
      footer={
        <ContactEditDialogActions
          cancelLabel={t("secondary:contacts.cancel")}
          disabled={dialog.isPending}
          formId={dialog.formId}
          onCancel={dialog.closeDialog}
          saveLabel={t("secondary:contacts.save")}
          savingLabel={t("secondary:contacts.saving")}
        />
      }
      initialFocusRef={dialog.nameInputRef}
      onOpenChange={(nextOpen) => {
        const isClosing = !nextOpen;
        if (isClosing) dialog.closeDialog();
      }}
      open={props.open}
      title={t("secondary:contacts.editDialogTitle")}
    >
      <ContactEditDialogFields
        edit={props.edit}
        fieldErrors={dialog.fieldErrors}
        isPending={dialog.isPending}
        nameInputRef={dialog.nameInputRef}
        onFieldEdited={dialog.clearFieldError}
        onSubmit={dialog.saveContact}
      />
      {isSaveFailed ? (
        <p role="alert">{t("secondary:contacts.editError")}</p>
      ) : null}
    </Dialog>
  );
}
