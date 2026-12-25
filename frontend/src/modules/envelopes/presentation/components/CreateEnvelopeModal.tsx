import { MotionPresence } from "@nex-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { ValidationIssue } from "@nexsignvault/validation";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { NexSignVaultErrorTranslator } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/index.js";
import type {
  EnvelopeCreateCommand,
  EnvelopeCreationResult,
} from "@/modules/envelopes/application/index.js";
import { CreateEnvelopeModalLayout } from "@/modules/envelopes/presentation/components/CreateEnvelopeModalLayout.js";
import type { RecipientContactPickerState } from "@/modules/envelopes/presentation/components/RecipientContactPicker.js";
import { useCreateEnvelopeForm } from "@/modules/envelopes/presentation/forms/use-create-envelope-form.js";

/**
 * Describes callbacks used by the create-envelope modal.
 *
 * @remarks
 * The parent owns modal visibility and provides envelope creation.
 *
 */
interface CreateEnvelopeModalProps {
  /**
   * Callback requesting modal closure.
   *
   * @remarks
   * The modal layout invokes this for dismissal.
   *
   */
  readonly onClose: () => void;
  /**
   * Lists contacts available for recipient selection.
   *
   * @remarks
   * The application root supplies this capability through the contact port.
   *
   */
  readonly listContacts: ContactPort["list"];
  /**
   * Active workspace used to scope the contact query cache.
   *
   * @remarks
   * Changing workspace prevents contacts from another workspace being reused.
   *
   */
  readonly workspaceId: string;
  /**
   * Callback submitting an envelope command.
   *
   * @remarks
   * Its result determines whether server errors are displayed.
   *
   */
  readonly onCreate: (
    request: EnvelopeCreateCommand,
  ) => Promise<EnvelopeCreationResult>;
}

/**
 * Identifies the form-level server error field.
 *
 * @remarks
 * Errors not associated with a recognized field are shown at this path.
 *
 */
const ROOT_SERVER_FIELD = "root.server";
/**
 * Represents the create-envelope form controls.
 *
 * @remarks
 * The type is derived from the form hook.
 *
 */
type CreateEnvelopeForm = ReturnType<typeof useCreateEnvelopeForm>;

/**
 * Loads active contacts for the current envelope recipient selection.
 *
 * @remarks
 * Workspace identity scopes the cache, and the query signal reaches the HTTP
 * adapter so obsolete requests can be cancelled.
 *
 * @param listContacts - Workspace-scoped contact application capability.
 *
 * @param workspaceId - Active workspace used in the query key.
 *
 * @returns Contact picker state with a retry action.
 *
 */
function useRecipientContactPicker(
  listContacts: ContactPort["list"],
  workspaceId: string,
): RecipientContactPickerState {
  const contactsQuery = useQuery({
    queryKey: ["contacts", "envelope-recipient", workspaceId],
    queryFn: ({ signal }) => listContacts("", "active", signal),
  });

  return {
    contacts: contactsQuery.data?.items ?? [],
    hasContactsError: contactsQuery.isError,
    isContactsPending: contactsQuery.isPending,
    isRetryingContacts: contactsQuery.isFetching,
    onRetryContacts: () => {
      void contactsQuery.refetch();
    },
  };
}

/**
 * Maps a server validation issue to a form error.
 *
 * @remarks
 * Known fields receive their translated issue; unknown fields use the fallback root error.
 *
 * @param issue - Validation issue returned by the server.
 *
 * @param options - Form error setter and translation options.
 *
 * @param options.setError - Operation used to set a form error.
 *
 * @param options.translateErrorCode - Translator for error messages.
 *
 * @param options.fallbackErrorCode - Code used for an unknown field.
 *
 * @returns Nothing; the form error state is updated.
 *
 */
function showIssue(
  issue: ValidationIssue,
  options: {
    /**
     * Form operation for setting an error.
     *
     * @remarks
     * Known fields and the root error use this operation.
     *
     */
    readonly setError: CreateEnvelopeForm["setError"];
    /**
     * Translator for error messages.
     *
     * @remarks
     * The issue code and parameters are translated before display.
     *
     */
    readonly translateErrorCode: NexSignVaultErrorTranslator;
    /**
     * Fallback error code for unknown fields.
     *
     * @remarks
     * Unknown field names are shown as a root error.
     *
     */
    readonly fallbackErrorCode: string;
  },
): void {
  const { setError, translateErrorCode, fallbackErrorCode } = options;
  const message = translateErrorCode(issue.errorCode, issue.params);

  switch (issue.field) {
    case "title": {
      setError("title", { message, type: "server" });
      break;
    }
    case "recipientEmail": {
      setError("recipientEmail", { message, type: "server" });
      break;
    }
    default: {
      setError(ROOT_SERVER_FIELD, {
        message: translateErrorCode(fallbackErrorCode),
      });
    }
  }
}

/**
 * Submits a command and displays any returned server errors.
 *
 * @remarks
 * Existing errors are cleared before submission; a rejected creation callback propagates to the caller.
 *
 * @param request - Envelope command to submit.
 *
 * @param options - Submission callback, form controls, and translator.
 *
 * @param options.onCreate - Envelope creation callback.
 *
 * @param options.form - Form whose errors are updated.
 *
 * @param options.translateErrorCode - Translator for returned error codes.
 *
 * @returns A promise resolving after the result is processed.
 *
 */
async function submitEnvelopeRequest(
  request: EnvelopeCreateCommand,
  options: {
    /**
     * Envelope creation callback.
     *
     * @remarks
     * The submission waits for its result.
     *
     */
    readonly onCreate: CreateEnvelopeModalProps["onCreate"];
    /**
     * Form controls for the submission.
     *
     * @remarks
     * Errors are cleared and then set from a failed result.
     *
     */
    readonly form: CreateEnvelopeForm;
    /**
     * Translator for error messages.
     *
     * @remarks
     * Server error codes are converted to display text.
     *
     */
    readonly translateErrorCode: NexSignVaultErrorTranslator;
  },
): Promise<EnvelopeCreationResult> {
  const { onCreate, form, translateErrorCode } = options;
  form.clearErrors();
  const result = await onCreate(request);
  const isSubmissionSuccessful = result.success;

  if (isSubmissionSuccessful) {
    return result;
  }

  const hasServerIssues = result.error.fieldErrors.length > 0;
  if (!hasServerIssues) {
    form.setError(ROOT_SERVER_FIELD, {
      message: translateErrorCode(result.error.errorCode),
      type: "server",
    });
  }

  for (const issue of result.error.fieldErrors) {
    showIssue(issue, {
      setError: form.setError,
      translateErrorCode,
      fallbackErrorCode: result.error.errorCode,
    });
  }

  return result;
}

/**
 * Renders the envelope creation modal.
 *
 * @remarks
 * The form hook supplies validation and the submission handler maps server errors to the form.
 *
 * @param root0 - Modal callbacks.
 *
 * @param root0.onClose - Callback requesting modal closure.
 *
 * @param root0.onCreate - Callback submitting the creation command.
 *
 * @param root0.listContacts - Workspace contact collection capability.
 *
 * @param root0.workspaceId - Current workspace cache scope.
 *
 * @returns The modal layout element.
 *
 */
export function CreateEnvelopeModal({
  listContacts,
  onClose,
  onCreate,
  workspaceId,
}: CreateEnvelopeModalProps) {
  const { t, translateErrorCode } = useNexSignVaultTranslation();
  const form = useCreateEnvelopeForm();
  const [isVisible, setIsVisible] = useState(true);
  const contactPicker = useRecipientContactPicker(listContacts, workspaceId);

  /**
   * Starts a dismiss transition while preserving the modal layer.
   *
   * @remarks
   * The parent removes the dialog after its presence transition completes.
   *
   * @returns The modal begins its exit transition.
   *
   */
  function requestClose(): void {
    if (isVisible) {
      setIsVisible(false);
    }
  }
  /**
   * Submits a validated form command.
   *
   * @remarks
   * Delegates result processing to the envelope request helper.
   *
   * @param request - Validated form command.
   *
   * @returns A promise resolving after submission processing.
   *
   */
  async function submit(request: EnvelopeCreateCommand): Promise<void> {
    const result = await submitEnvelopeRequest(request, {
      onCreate,
      form,
      translateErrorCode,
    });

    const wasSuccessful = result.success;
    if (wasSuccessful) {
      requestClose();
    }
  }

  return (
    <MotionPresence
      accessibleWhileExiting
      blockInteractionsOnExit
      onExitComplete={onClose}
      preset="fade"
      visible={isVisible}
    >
      {({ isVisible: isModalVisible }) => (
        <CreateEnvelopeModalLayout
          form={form}
          contactPicker={contactPicker}
          isClosing={!isModalVisible}
          onClose={requestClose}
          onSubmit={submit}
          t={t}
          translateErrorCode={translateErrorCode}
        />
      )}
    </MotionPresence>
  );
}
