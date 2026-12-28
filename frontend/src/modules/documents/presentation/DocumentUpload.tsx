import { Button, FileDropzone } from "@nex-ui/react";
import { useRef, useState, type ReactNode } from "react";

import { documentConstraints } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { DocumentError } from "@/modules/documents/presentation/DocumentError.js";
import type {
  DocumentUploadFile,
  useDocumentLibrary,
} from "@/modules/documents/presentation/use-document-library.js";

/**
 * Translation key for removing a selected document from the queue.
 *
 * @remarks
 * The filename is appended to the localized action for accessibility.
 *
 */
const REMOVE_FILE_LABEL = "secondary:documents.uploadRemove";

/**
 * Translation key for the confirmation shown after all selected files upload.
 *
 * @remarks
 * Partial success is reported alongside the failed files instead.
 *
 */
const UPLOAD_SUCCESS_LABEL = "secondary:documents.uploadSuccessDescription";

/**
 * Hook return type shared by the upload subcomponents.
 *
 * @remarks
 * The public UI consumes only query and mutation state, not HTTP adapters.
 *
 */
type Library = ReturnType<typeof useDocumentLibrary>;

/**
 * Filters files using the canonical document media type and size constraints.
 *
 * @remarks
 * The server repeats validation before it persists any uploaded content.
 *
 * @param files - Files selected in the picker or dropped onto the surface.
 *
 * @returns Accepted PDF files and files that need corrective feedback.
 *
 */
function validateDocumentFiles(files: readonly File[]) {
  const accepted = files.filter(
    (file) =>
      file.type === documentConstraints.contentType &&
      file.size <= documentConstraints.maximumSize,
  );
  const acceptedFiles = new Set(accepted);
  return {
    accepted,
    rejected: files.filter((file) => !acceptedFiles.has(file)),
  };
}

/**
 * Displays queued file names with individually removable entries.
 *
 * @remarks
 * Removing a queued file never sends a request to the document service.
 *
 * @param props - Queue entries and row actions.
 *
 * @param props.files - Files currently waiting for submission.
 *
 * @param props.disabled - Whether upload activity prevents queue changes.
 *
 * @param props.onRemove - Removes one selected file from the queue.
 *
 * @returns A list of queued files and remove buttons.
 *
 */
function DocumentUploadFileList({
  files,
  disabled,
  onRemove,
}: {
  /**
   * Queued files are retained until upload or removal.
   *
   * @remarks
   * Queue entries retain the browser file until upload or removal.
   *
   */
  readonly files: readonly DocumentUploadFile[];
  /**
   * Active uploads prevent queue changes.
   *
   * @remarks
   * Active uploads prevent removal from the in-flight batch.
   *
   */
  readonly disabled: boolean;
  /**
   * Removes one pending file without submitting a request.
   *
   * @remarks
   * Removing an entry affects only the pending selection.
   *
   */
  readonly onRemove: (file: DocumentUploadFile) => void;
}) {
  const { t } = useNexSignVaultTranslation();
  return (
    <ul className="document-upload-selection">
      {files.map((selectedFile) => (
        <li className="document-upload-file" key={selectedFile.id}>
          <span>{selectedFile.file.name}</span>
          <Button
            aria-label={`${t(REMOVE_FILE_LABEL)} ${selectedFile.file.name}`}
            disabled={disabled}
            onClick={() => {
              onRemove(selectedFile);
            }}
            size="sm"
            variant="ghost"
          >
            {t(REMOVE_FILE_LABEL)}
          </Button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Presents submit and clear actions for the current upload queue.
 *
 * @remarks
 * The queue remains editable after partial success so failed files can retry.
 *
 * @param props - Button states and callbacks.
 *
 * @param props.disabled - Whether a file batch is being processed.
 *
 * @param props.onSubmit - Submits all queued files through the HTTP port.
 *
 * @param props.onCancel - Clears the queue or cancels an active upload.
 *
 * @returns Actions for the queued upload.
 *
 */
function DocumentUploadActions({
  disabled,
  onSubmit,
  onCancel,
}: {
  /**
   * Prevents duplicate submission while requests are active.
   *
   * @remarks
   * The control state prevents duplicate submissions.
   *
   */
  readonly disabled: boolean;
  /**
   * Submits the currently selected files.
   *
   * @remarks
   * The parent submits through the application document port.
   *
   */
  readonly onSubmit: () => void;
  /**
   * Clears the selection or requests cancellation of an active batch.
   *
   * @remarks
   * Clearing does not affect already persisted documents.
   *
   */
  readonly onCancel: () => void;
}) {
  const { t } = useNexSignVaultTranslation();
  return (
    <div className="document-upload-actions">
      <Button onClick={onCancel} variant="ghost">
        {t("secondary:documents.uploadCancel")}
      </Button>
      <Button
        loading={disabled}
        loadingLabel={t("secondary:documents.uploadProgress")}
        onClick={onSubmit}
      >
        {t("secondary:documents.uploadSubmit")}
      </Button>
    </div>
  );
}

/**
 * Shows progress, batch success, and per-file failures.
 *
 * @remarks
 * Successful files are refreshed independently of any failed items.
 *
 * @param props - Document query and upload mutation state.
 *
 * @param props.library - Workspace-scoped document operations.
 *
 * @returns Contextual upload status and failure details.
 *
 */
function DocumentUploadFeedback({
  library,
}: {
  /**
   * Supplies the current workspace upload outcome.
   *
   * @remarks
   * The mutation carries per-file outcomes for the current queue.
   *
   */
  readonly library: Library;
}) {
  const { t } = useNexSignVaultTranslation();
  const result = library.upload.data;
  const failures = result?.failures ?? [];
  const statusKey = getUploadStatusKey(result);
  const hasStatus = statusKey !== null;
  const hasUnexpectedFailure = library.upload.isError;
  const feedback: ReactNode[] = [
    hasStatus ? (
      <p key="upload-result" role="status">
        {t(statusKey)}
      </p>
    ) : null,
    ...failures.map((failure) => (
      <div className="document-upload-failure" key={failure.id}>
        <p>{failure.file.name}</p>
        <DocumentError error={failure.error} />
      </div>
    )),
    hasUnexpectedFailure ? (
      <DocumentError error={library.upload.error} key="upload-error" />
    ) : null,
  ];
  return <>{feedback}</>;
}

/**
 * Selects feedback for a completed or cancelled upload batch.
 *
 * @remarks Partial failures are displayed alongside their individual files.
 *
 * @param result - Most recent upload result, if available.
 *
 * @returns A localized message key or null when no summary applies.
 *
 */
function getUploadStatusKey(result: Library["upload"]["data"]) {
  const wasCancelled = result?.cancelled ?? false;
  if (wasCancelled) return "secondary:documents.uploadCancelled";
  const isComplete =
    result !== undefined &&
    result.uploadedCount > 0 &&
    result.failures.length === 0;
  return isComplete ? UPLOAD_SUCCESS_LABEL : null;
}

/**
 * Retains failed and unconfirmed selections after a batch.
 *
 * @remarks Confirmed successful files are not included in the retry queue.
 *
 * @param result - Completed or cancelled batch outcome.
 *
 * @returns Files that still require user review.
 *
 */
function getRemainingFiles(result: NonNullable<Library["upload"]["data"]>) {
  return [
    ...result.failures.map(({ id, file }) => ({ id, file })),
    ...result.remaining,
  ];
}

/**
 * Assigns independent queue identities to selected files.
 *
 * @remarks Identical file metadata must not collapse separate selections.
 *
 * @param files - Files accepted by the dropzone.
 *
 * @param selectionId - Identity of the current selection event.
 *
 * @returns Queue entries with unique identifiers.
 *
 */
function toUploadFiles(files: readonly File[], selectionId: number) {
  return files.map((file, index) => ({ file, id: `${selectionId}-${index}` }));
}

/**
 * Submits one batch at a time and retains files that were not confirmed.
 *
 * @remarks The synchronous guard also covers repeated activation before render.
 *
 * @param library - Workspace-scoped upload mutation.
 *
 * @param files - Current upload queue.
 *
 * @param setFiles - Replaces the queue after the batch settles.
 *
 * @returns A guarded upload action.
 *
 */
function useSubmitDocumentUpload(
  library: Library,
  files: readonly DocumentUploadFile[],
  setFiles: (files: readonly DocumentUploadFile[]) => void,
) {
  const isSubmitting = useRef(false);
  return () => {
    const isAlreadySubmitting = isSubmitting.current;
    if (isAlreadySubmitting) return;
    isSubmitting.current = true;
    library.upload.mutate(files, {
      onSuccess: (result) => {
        setFiles(getRemainingFiles(result));
      },
      onSettled: () => {
        isSubmitting.current = false;
      },
    });
  };
}

/**
 * Manages selected upload files and the batch mutation lifecycle.
 *
 * @remarks
 * Only unsuccessful files remain selected after the HTTP batch completes.
 *
 * @param library - Workspace-scoped query and mutation state.
 *
 * @returns Selection state and callbacks for the upload controls.
 *
 */
function useDocumentUploadState(library: Library) {
  const [selectedFiles, setSelectedFiles] = useState<
    readonly DocumentUploadFile[]
  >([]);
  const [hasRejectedFiles, setHasRejectedFiles] = useState(false);
  const isUploading = library.upload.isPending;
  const nextSelectionId = useRef(0);
  /**
   * Replaces the pending queue and clears previous operation feedback.
   *
   * @remarks
   * New selection replaces rather than appends to the previous batch.
   *
   * @param files - Files validated by the dropzone.
   *
   * @returns No value.
   *
   */
  const handleAcceptedFiles = (files: readonly File[]) => {
    library.upload.reset();
    setHasRejectedFiles(false);
    nextSelectionId.current += 1;
    setSelectedFiles(toUploadFiles(files, nextSelectionId.current));
  };
  /**
   * Removes one file from the pending queue.
   *
   * @remarks
   * Matching browser file metadata keeps unrelated selections unchanged.
   *
   * @param selectedFile - File selected for removal.
   *
   * @returns No value.
   *
   */
  const removeSelectedFile = (selectedFile: DocumentUploadFile) => {
    setSelectedFiles((current) =>
      current.filter((candidate) => candidate.id !== selectedFile.id),
    );
  };
  const submitSelectedFiles = useSubmitDocumentUpload(
    library,
    selectedFiles,
    setSelectedFiles,
  );
  /**
   * Cancels an active request or clears a non-pending selection.
   *
   * @remarks
   * Persisted documents remain in the collection.
   *
   * @returns No value.
   *
   */
  const clearSelection = () => {
    if (isUploading) {
      library.upload.cancel();
      return;
    }
    library.upload.reset();
    setSelectedFiles([]);
    setHasRejectedFiles(false);
  };
  return {
    clearSelection,
    handleAcceptedFiles,
    hasRejectedFiles,
    hasSelection: selectedFiles.length > 0,
    isUploading,
    removeSelectedFile,
    selectedFiles,
    setRejectedFiles: setHasRejectedFiles,
    submitSelectedFiles,
  };
}

/**
 * Renders file selection, upload progress, and per-file outcomes.
 *
 * @remarks
 * Selection and upload controls stay in the document presentation layer while
 * persistence and workspace isolation remain behind the application port.
 *
 * @param props - Workspace document operations and upload state.
 *
 * @param props.library - Shared query and mutation state for this workspace.
 *
 * @returns A selectable PDF dropzone and its upload controls.
 *
 */
export function DocumentUpload({
  library,
}: {
  /**
   * Shares the collection query and upload mutation with the list page.
   *
   * @remarks
   * The same upload mutation also refreshes this workspace's collection.
   *
   */
  readonly library: Library;
}) {
  const { t } = useNexSignVaultTranslation();
  const uploadState = useDocumentUploadState(library);
  const hasRejectedFiles = uploadState.hasRejectedFiles;
  const hasSelectedFiles = uploadState.hasSelection;

  return (
    <section
      aria-label={t("secondary:documents.uploadDialogTitle")}
      className="document-upload"
    >
      <FileDropzone
        accept="application/pdf"
        description={t("secondary:documents.uploadDropzoneDescription")}
        disabled={uploadState.isUploading}
        draggingLabel={t("secondary:documents.uploadDropzoneDragging")}
        label={t("secondary:documents.uploadDropzoneLabel")}
        multiple
        onFilesAccepted={uploadState.handleAcceptedFiles}
        onFilesRejected={() => {
          uploadState.setRejectedFiles(true);
        }}
        onValidate={validateDocumentFiles}
      />
      {hasRejectedFiles && (
        <p role="alert">{t("secondary:documents.uploadRejected")}</p>
      )}
      {hasSelectedFiles && (
        <>
          <DocumentUploadFileList
            disabled={uploadState.isUploading}
            files={uploadState.selectedFiles}
            onRemove={uploadState.removeSelectedFile}
          />
          <DocumentUploadActions
            disabled={uploadState.isUploading}
            onCancel={uploadState.clearSelection}
            onSubmit={uploadState.submitSelectedFiles}
          />
        </>
      )}
      <DocumentUploadFeedback library={library} />
    </section>
  );
}
