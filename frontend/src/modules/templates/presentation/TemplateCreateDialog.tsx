import { Dialog } from "@nex-ui/react";
import { useEffect, useRef, useState, type RefObject } from "react";

import { TemplateFormActions } from "@/modules/templates/presentation/TemplateFormActions.js";
import {
  TemplateFormFields,
  useTemplateFormValues,
} from "@/modules/templates/presentation/TemplateFormFields.js";
import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import type { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Identifier connecting create-dialog fields to the footer submit action.
 *
 * @remarks
 * Footer actions sit outside the form element and use the native form attribute.
 *
 */
const templateCreateFormId = "template-create-form";

/**
 * Inputs for the dedicated template creation dialog.
 *
 * @remarks
 * The page header supplies its pending guard and return-focus reference.
 *
 */
interface TemplateCreateDialogProps {
  /**
   * Shared operation state for creation and the page action.
   *
   * @remarks
   * Pending state disables controls and announces saving.
   *
   */
  readonly action: ReturnType<typeof usePendingAction>;
  /**
   * Current page model and localized labels.
   *
   * @remarks
   * Creation remains behind the page model callbacks.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Trigger element receiving focus after dialog dismissal.
   *
   * @remarks
   * The page header owns the create action reference.
   *
   */
  readonly returnFocusRef: RefObject<HTMLButtonElement>;
}

/**
 * Owns create-dialog field values, open resets, and save-failure tracking.
 *
 * @remarks
 * Fields reset whenever the dialog opens so earlier dismissed attempts do not
 * leak into a later creation session.
 *
 * @param model - Current page model and creation callback.
 *
 * @param action - Shared operation state guarding pending submissions.
 *
 * @returns Dialog state, field setters, and the submission callback.
 *
 */
function useTemplateCreateDialogState(
  model: TemplatePageModel,
  action: ReturnType<typeof usePendingAction>,
) {
  const { name, description, isNameValid, setName, setDescription } =
    useTemplateFormValues("", "");
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [isSaveFailed, setIsSaveFailed] = useState(false);
  const isDialogOpen = model.isCreating;
  const isPending = action.pending !== null;
  const hasChanges = name.length > 0 || description.length > 0;

  useEffect(() => {
    if (isDialogOpen) {
      setName("");
      setDescription("");
      setIsSaveFailed(false);
    }
  }, [isDialogOpen, setName, setDescription]);

  /**
   * Submits template values and records a recoverable save failure.
   *
   * @remarks
   * A failed create request keeps the dialog open for another attempt.
   *
   * @param nextName - Normalized submitted template name.
   *
   * @param nextDescription - Submitted template description.
   *
   * @returns Whether creation succeeded.
   *
   */
  async function submit(
    nextName: string,
    nextDescription: string,
  ): Promise<boolean> {
    setIsSaveFailed(false);
    const wasCreated = await model.createTemplate(nextName, nextDescription);
    const didFail = !wasCreated;
    if (didFail) {
      setIsSaveFailed(true);
    }
    return wasCreated;
  }

  return {
    description,
    hasChanges,
    isDialogOpen,
    isNameValid,
    isPending,
    isSaveFailed,
    name,
    nameInputRef,
    setDescription,
    setName,
    submit,
  };
}

/**
 * Updates page visibility when the create dialog requests a close.
 *
 * @remarks
 * Only the closing transition clears the page's creating flag.
 *
 * @param model - Page model that owns the dialog visibility state.
 *
 * @param nextOpen - Requested dialog visibility from the dialog component.
 *
 * @returns Nothing; closing requests update the page state.
 *
 */
function requestCreateDialogVisibility(
  model: TemplatePageModel,
  nextOpen: boolean,
): void {
  const isClosing = !nextOpen;
  if (isClosing) {
    model.setIsCreating(false);
  }
}

/**
 * Renders the dedicated dialog for creating one template.
 *
 * @remarks
 * Values are cleared on each open, dirty edits block accidental dismissal, and
 * failed saves keep the dialog open with entered values intact.
 *
 * @param props - Pending guard, page model and trigger reference.
 *
 * @returns A modal template creation dialog.
 *
 */
export function TemplateCreateDialog(props: TemplateCreateDialogProps) {
  const { model } = props;
  const state = useTemplateCreateDialogState(model, props.action);
  const isCloseDisabled = state.isPending || state.hasChanges;
  const isDismissEnabled = !state.isPending && !state.hasChanges;
  const isSaveFailed = state.isSaveFailed;

  return (
    <Dialog
      closeDisabled={isCloseDisabled}
      closeLabel={model.t("common:actions.close")}
      closeOnBackdrop={isDismissEnabled}
      closeOnEscape={isDismissEnabled}
      description={model.t("secondary:templates.createDialogDescription")}
      footer={
        <TemplateFormActions
          action={props.action}
          formId={templateCreateFormId}
          isNameValid={state.isNameValid}
          model={model}
          onCancel={() => {
            model.setIsCreating(false);
          }}
          submitLabel={model.t("secondary:templates.create")}
        />
      }
      initialFocusRef={state.nameInputRef}
      onOpenChange={(nextOpen) => {
        requestCreateDialogVisibility(model, nextOpen);
      }}
      open={state.isDialogOpen}
      returnFocusRef={props.returnFocusRef}
      title={model.t("secondary:templates.createDialogTitle")}
    >
      <TemplateFormFields
        action={props.action}
        description={state.description}
        formId={templateCreateFormId}
        model={model}
        name={state.name}
        nameInputRef={state.nameInputRef}
        onDescriptionChange={state.setDescription}
        onNameChange={state.setName}
        onSubmit={state.submit}
      />
      {isSaveFailed ? (
        <p role="alert">{model.t("secondary:templates.editError")}</p>
      ) : null}
    </Dialog>
  );
}
