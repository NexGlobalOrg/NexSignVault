import { TextInput } from "@nex-ui/react";
import { useId, useState, type RefObject } from "react";

import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import type { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Holds the mutable template name and description values for a form.
 *
 * @remarks
 * Validity is derived from the trimmed current name.
 *
 * @param initialName - Initial displayed template name.
 *
 * @param initialDescription - Initial displayed template description.
 *
 * @returns Current values, setters, and derived name validity.
 *
 */
export function useTemplateFormValues(
  initialName: string,
  initialDescription: string,
) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const normalizedName = name.trim();
  return {
    name,
    description,
    isNameValid: normalizedName.length > 0,
    setName,
    setDescription,
  };
}

/**
 * Inputs for the shared template name and description fields.
 *
 * @remarks
 * Fields belong to either a create or edit dialog form.
 *
 */
interface TemplateFormFieldsProps {
  /**
   * Current page model and localized field labels.
   *
   * @remarks
   * Field labels and pending state are read from the model.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Shared operation state for the form.
   *
   * @remarks
   * Pending state disables the fields.
   *
   */
  readonly action: ReturnType<typeof usePendingAction>;
  /**
   * Current template name value.
   *
   * @remarks
   * The parent owns the value and its updates.
   *
   */
  readonly name: string;
  /**
   * Current template description value.
   *
   * @remarks
   * The parent owns the value and its updates.
   *
   */
  readonly description: string;
  /**
   * Optional form identifier used by external submit controls.
   *
   * @remarks
   * Dialog footer actions reference this identifier.
   *
   */
  readonly formId?: string;
  /**
   * Optional reference to the name input for initial dialog focus.
   *
   * @remarks
   * The reference is forwarded to the name TextInput.
   *
   */
  readonly nameInputRef?: RefObject<HTMLInputElement>;
  /**
   * Reports a changed template name.
   *
   * @remarks
   * The parent owns the value.
   *
   */
  readonly onNameChange: (value: string) => void;
  /**
   * Reports a changed template description.
   *
   * @remarks
   * The parent owns the value.
   *
   */
  readonly onDescriptionChange: (value: string) => void;
  /**
   * Persists valid template values and reports whether saving succeeded.
   *
   * @remarks
   * The form guards submission with the shared pending action.
   *
   */
  readonly onSubmit: (name: string, description: string) => Promise<boolean>;
}

/**
 * Renders template name and description fields inside their form element.
 *
 * @remarks
 * Empty names cannot be submitted; a touched invalid name shows an associated
 * validation error while a failed save retains entered values.
 *
 * @param props - Field values, model, and submission callbacks.
 *
 * @returns Template form fields inside a validated form element.
 *
 */
/**
 * Tracks whether the template name field has shown its validation state.
 *
 * @remarks
 * The error appears only after editing and remains associated with the input.
 *
 * @param isNameValid - Whether the trimmed name satisfies submission rules.
 *
 * @returns Error state, association id, and the edit marker setter.
 *
 */
function useTemplateNameFeedback(isNameValid: boolean) {
  const nameErrorId = useId();
  const [hasNameBeenEdited, setHasNameBeenEdited] = useState(false);
  const hasNameError = hasNameBeenEdited && !isNameValid;
  return { hasNameError, nameErrorId, markNameEdited: setHasNameBeenEdited };
}

/**
 * Renders the optional template description field.
 *
 * @remarks
 * The field is disabled while the shared pending action is running.
 *
 * @param props - Description value, change callback, and shared state.
 *
 * @param props.model - Current page model providing the localized label.
 *
 * @param props.action - Shared operation state disabling the input.
 *
 * @param props.description - Current description value.
 *
 * @param props.onDescriptionChange - Reports the changed description text.
 *
 * @returns The labeled description input.
 *
 */
function TemplateDescriptionField(props: {
  /**
   * Current page model providing the localized label.
   *
   * @remarks
   * The description label comes from the page model.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Shared operation state disabling the input.
   *
   * @remarks
   * Pending submissions prevent further edits.
   *
   */
  readonly action: ReturnType<typeof usePendingAction>;
  /**
   * Current description value.
   *
   * @remarks
   * The parent owns the value and its updates.
   *
   */
  readonly description: string;
  /**
   * Reports the changed description text.
   *
   * @remarks
   * The parent stores the updated value.
   *
   */
  readonly onDescriptionChange: (value: string) => void;
}) {
  const isPending = props.action.pending !== null;
  return (
    <label className="workspace-form-field">
      <span>{props.model.labels.descriptionLabel}</span>
      <TextInput
        disabled={isPending}
        value={props.description}
        onChange={(event) => {
          props.onDescriptionChange(event.currentTarget.value);
        }}
      />
    </label>
  );
}

/**
 * Renders template name and description fields inside their form element.
 *
 * @remarks
 * Empty names cannot be submitted; a touched invalid name shows an associated
 * validation error while a failed save retains entered values.
 *
 * @param props - Field values, model, and submission callbacks.
 *
 * @returns Template form fields inside a validated form element.
 *
 */
export function TemplateFormFields(props: TemplateFormFieldsProps) {
  const isNameValid = props.name.trim().length > 0;
  const { hasNameError, nameErrorId, markNameEdited } =
    useTemplateNameFeedback(isNameValid);
  const nameErrorMessage = hasNameError
    ? props.model.t("secondary:templates.nameRequired")
    : undefined;
  return (
    <form
      className="workspace-collection-form"
      id={props.formId}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const canSubmit = isNameValid;
        if (canSubmit) {
          void props.action.run("save", () =>
            props.onSubmit(props.name.trim(), props.description),
          );
        }
      }}
    >
      <label className="workspace-form-field">
        <span>{props.model.labels.nameLabel}</span>
        <TextInput
          aria-describedby={hasNameError ? nameErrorId : undefined}
          disabled={props.action.pending !== null}
          invalid={hasNameError}
          ref={props.nameInputRef}
          value={props.name}
          onChange={(event) => {
            markNameEdited(true);
            props.onNameChange(event.currentTarget.value);
          }}
        />
      </label>
      {hasNameError ? (
        <p id={nameErrorId} role="alert">
          {nameErrorMessage}
        </p>
      ) : null}
      <TemplateDescriptionField
        action={props.action}
        description={props.description}
        model={props.model}
        onDescriptionChange={props.onDescriptionChange}
      />
    </form>
  );
}
