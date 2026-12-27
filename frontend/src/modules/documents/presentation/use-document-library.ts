import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, type MutableRefObject } from "react";

import type {
  DocumentMetadata,
  ListDocumentsQuery,
} from "@nexsignvault/validation/documents";

import {
  documentQueryKeys,
  type DocumentPort,
} from "@/modules/documents/application/index.js";

/**
 * Time allowed for the browser to consume a temporary download URL.
 *
 * @remarks
 * Revoking immediately can interrupt browser download initiation.
 *
 */
const DOWNLOAD_URL_LIFETIME_MS = 1_000;

/**
 * Identifies a document and the name submitted by the user.
 *
 * @remarks
 * The server validates the replacement before changing stored metadata.
 *
 */
interface RenameInput {
  /**
   * Identifier within the active workspace.
   *
   * @remarks
   * The backend verifies this identifier against its workspace scope.
   *
   */
  readonly documentId: string;
  /**
   * Replacement display name.
   *
   * @remarks
   * Valid names are stored without modification.
   *
   */
  readonly name: string;
}

/**
 * Identifies a selected file independently of its filename or size.
 *
 * @remarks
 * Queue identity preserves distinct files that share browser metadata.
 *
 */
export interface DocumentUploadFile {
  /**
   * Unique identifier assigned when the user selects a file.
   *
   * @remarks
   * The identifier is used only for the current client-side upload queue.
   *
   */
  readonly id: string;
  /**
   * Browser file submitted through the application document port.
   *
   * @remarks
   * The backend validates content and metadata before persistence.
   *
   */
  readonly file: File;
}

/**
 * Records a file that failed within a multi-document upload request.
 *
 * @remarks
 * The selected file and error are retained for localized feedback and retry.
 *
 */
interface UploadFailure extends DocumentUploadFile {
  /**
   * File that could not be stored.
   *
   * @remarks
   * Retains the exact selection so the user can retry only unsuccessful items.
   *
   */
  /**
   * Request failure returned by the document port.
   *
   * @remarks
   * The presentation maps normalized failures to localized messages.
   *
   */
  readonly error: unknown;
  /**
   * Indicates this file was not persisted.
   *
   * @remarks
   * This discriminant separates retryable file errors from successful results.
   *
   */
  readonly status: "failed";
}

/**
 * Outcome of a completed upload batch.
 *
 * @remarks
 * Successful and failed files are reported together for partial recovery.
 *
 */
interface UploadBatchResult {
  /**
   * Number of files persisted successfully.
   *
   * @remarks
   * Counts server-confirmed files rather than selected items.
   *
   */
  readonly uploadedCount: number;
  /**
   * Files that remain available for retry.
   *
   * @remarks
   * Failed files remain in the selection and can be submitted again.
   *
   */
  readonly failures: readonly UploadFailure[];
  /**
   * Files whose upload was not confirmed after cancellation.
   *
   * @remarks The active request may have reached the server despite abortion.
   *
   */
  readonly remaining: readonly DocumentUploadFile[];
  /**
   * Whether the batch stopped before all files were confirmed.
   *
   * @remarks Cancellation is distinct from a per-file failure.
   *
   */
  readonly cancelled: boolean;
}

/**
 * One successful HTTP upload within a batch.
 *
 * @remarks
 * The port's validated response confirms persistence before reporting success.
 *
 */
interface UploadSuccess {
  /**
   * Confirms that the document was stored successfully.
   *
   * @remarks
   * The matching file is omitted because only failed files need further action.
   *
   */
  readonly id: string;
  /**
   * Confirms that this item was persisted.
   *
   * @remarks
   * The batch uses this state to count successful requests.
   *
   */
  readonly status: "uploaded";
}

/**
 * Identifies cancellation even when the transport rejects with a generic error.
 *
 * @remarks The signal may be aborted while an upload request is awaiting.
 *
 * @param signal - Batch cancellation signal.
 *
 * @param error - Error returned by the document port.
 *
 * @returns Whether the failure represents an interrupted upload.
 *
 */
function isUploadCancelled(signal: AbortSignal, error: unknown): boolean {
  const isAbortError =
    error instanceof DOMException && error.name === "AbortError";
  return signal.aborted || isAbortError;
}

/**
 * Uploads one selected file and returns its request outcome.
 *
 * @remarks
 * Cancellation propagates so a workspace change stops the remaining batch.
 *
 * @param selectedFile - User-selected PDF and its queue identity.
 *
 * @param documents - Application-owned document operations.
 *
 * @param signal - Batch cancellation signal.
 *
 * @returns Success or a retryable per-file failure.
 *
 */
async function uploadDocumentFile(
  selectedFile: DocumentUploadFile,
  documents: DocumentPort,
  signal: AbortSignal,
): Promise<UploadSuccess | UploadFailure> {
  const isCancelled = signal.aborted;
  if (isCancelled) {
    throw new DOMException("Upload cancelled.", "AbortError");
  }
  try {
    await documents.upload(selectedFile.file, signal);
    return { id: selectedFile.id, status: "uploaded" };
  } catch (error) {
    const shouldCancelBatch = isUploadCancelled(signal, error);
    if (shouldCancelBatch) {
      throw error;
    }
    return { ...selectedFile, error, status: "failed" };
  }
}

/**
 * Processes files sequentially to bound simultaneous upload requests.
 *
 * @remarks
 * Each file outcome is preserved so partial success does not discard failures.
 *
 * @param files - Selected PDF files.
 *
 * @param documents - Application-owned document operations.
 *
 * @param signal - Batch cancellation signal.
 *
 * @returns Counts successful uploads and retains failed files.
 *
 */
async function uploadDocumentBatch(
  files: readonly DocumentUploadFile[],
  documents: DocumentPort,
  signal: AbortSignal,
): Promise<UploadBatchResult> {
  const failures: UploadFailure[] = [];
  let uploadedCount = 0;
  for (const [index, selectedFile] of files.entries()) {
    try {
      const outcome = await uploadDocumentFile(selectedFile, documents, signal);
      const hasFailed = outcome.status === "failed";
      if (hasFailed) {
        failures.push(outcome);
      } else {
        uploadedCount += 1;
      }
    } catch (error) {
      const isCancelled = signal.aborted;
      if (!isCancelled) throw error;
      return {
        uploadedCount,
        failures,
        remaining: files.slice(index),
        cancelled: true,
      };
    }
  }
  return { uploadedCount, failures, remaining: [], cancelled: false };
}

/**
 * Owns cancellation and cache refresh for document upload batches.
 *
 * @remarks
 * The query is refreshed whenever at least one file was persisted.
 *
 * @param workspaceId - Cache scope for the active workspace.
 *
 * @param documents - Application-owned document operations.
 *
 * @param controllers - Mutations cancelled with the caller's lifecycle.
 *
 * @returns Upload mutation state for the presentation.
 *
 */
function useUploadDocuments(
  workspaceId: string,
  documents: DocumentPort,
  controllers: MutableRefObject<Set<AbortController>>,
) {
  const queryClient = useQueryClient();
  const queryKey = documentQueryKeys.workspace(workspaceId);
  const activeUpload = useRef<AbortController | null>(null);
  const mutation = useMutation({
    mutationFn: async (files: readonly DocumentUploadFile[]) => {
      const controller = new AbortController();
      activeUpload.current = controller;
      controllers.current.add(controller);
      try {
        return await uploadDocumentBatch(files, documents, controller.signal);
      } finally {
        controllers.current.delete(controller);
        const isCurrentUpload = activeUpload.current === controller;
        if (isCurrentUpload) activeUpload.current = null;
      }
    },
    onSettled: async (result) => {
      const hasUploadedDocuments =
        result !== undefined && (result.uploadedCount > 0 || result.cancelled);
      if (hasUploadedDocuments) {
        await queryClient.invalidateQueries({ queryKey });
      }
    },
  });
  /**
   * Requests cancellation of the current upload batch.
   *
   * @remarks A server may already have accepted the in-flight file.
   *
   * @returns Nothing; the active request receives an abort signal.
   *
   */
  function cancel(): void {
    activeUpload.current?.abort();
  }
  return { ...mutation, cancel };
}

/**
 * Coordinates a cancellable rename and refreshes the scoped collection.
 *
 * @remarks
 * The caller aborts outstanding controllers when its workspace changes.
 *
 * @param workspaceId - Workspace cache scope.
 *
 * @param documents - Application-owned document operations.
 *
 * @param controllers - Mutations cancelled with the caller's lifecycle.
 *
 * @returns The rename mutation state.
 *
 */
function useRenameDocument(
  workspaceId: string,
  documents: DocumentPort,
  controllers: MutableRefObject<Set<AbortController>>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RenameInput) => {
      const controller = new AbortController();
      controllers.current.add(controller);
      try {
        return await documents.rename(
          input.documentId,
          input.name,
          controller.signal,
        );
      } finally {
        controllers.current.delete(controller);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: documentQueryKeys.workspace(workspaceId),
      });
    },
  });
}

/**
 * Coordinates a cancellable copy and refreshes the scoped collection.
 *
 * @remarks
 * A separate request creates each copy and the caller owns cancellation.
 *
 * @param workspaceId - Workspace cache scope.
 *
 * @param documents - Application-owned document operations.
 *
 * @param controllers - Mutations cancelled with the caller's lifecycle.
 *
 * @returns The copy mutation state.
 *
 */
function useDuplicateDocument(
  workspaceId: string,
  documents: DocumentPort,
  controllers: MutableRefObject<Set<AbortController>>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (documentId: string) => {
      const controller = new AbortController();
      controllers.current.add(controller);
      try {
        return await documents.duplicate(documentId, controller.signal);
      } finally {
        controllers.current.delete(controller);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: documentQueryKeys.workspace(workspaceId),
      });
    },
  });
}

/**
 * Coordinates a cancellable deletion and refreshes the scoped collection.
 *
 * @remarks
 * Deleted documents are removed from the visible list after server success.
 *
 * @param workspaceId - Workspace cache scope.
 *
 * @param documents - Application-owned document operations.
 *
 * @param controllers - Mutations cancelled with the caller's lifecycle.
 *
 * @returns The deletion mutation state.
 *
 */
function useRemoveDocument(
  workspaceId: string,
  documents: DocumentPort,
  controllers: MutableRefObject<Set<AbortController>>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (documentId: string) => {
      const controller = new AbortController();
      controllers.current.add(controller);
      try {
        await documents.remove(documentId, controller.signal);
      } finally {
        controllers.current.delete(controller);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: documentQueryKeys.workspace(workspaceId),
      });
    },
  });
}

/**
 * Initiates a browser download and schedules object URL cleanup.
 *
 * @remarks
 * The temporary link preserves the validated document filename.
 *
 * @param content - PDF bytes returned by the document port.
 *
 * @param name - Filename from validated document metadata.
 *
 * @returns No value; a temporary link starts the browser download.
 *
 */
function saveDocument(content: Blob, name: string): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, DOWNLOAD_URL_LIFETIME_MS);
  }
}

/**
 * Owns workspace document requests and their cancellation lifecycle.
 *
 * @remarks
 * Query cache keys isolate workspaces, and unmounting cancels active mutations.
 *
 * @param workspaceId - Workspace cache scope.
 *
 * @param documents - Application-owned document operations.
 *
 * @param query - Validated server-side collection query.
 *
 * @returns Query and mutation state for presentation.
 *
 */
export function useDocumentLibrary(
  workspaceId: string,
  documents: DocumentPort,
  query: ListDocumentsQuery,
) {
  const controllers = useRef(new Set<AbortController>());
  const queryKey = documentQueryKeys.list(workspaceId, query);
  const list = useQuery({
    queryKey,
    queryFn: ({ signal }) => documents.list(query, signal),
  });

  useEffect(() => {
    const active = controllers.current;
    return () => {
      for (const controller of active) controller.abort();
      active.clear();
    };
  }, [workspaceId]);

  const upload = useUploadDocuments(workspaceId, documents, controllers);
  const download = useMutation({
    mutationFn: async (item: DocumentMetadata) => {
      const controller = new AbortController();
      controllers.current.add(controller);
      try {
        const content = await documents.download(item.id, controller.signal);
        saveDocument(content, item.name);
      } finally {
        controllers.current.delete(controller);
      }
    },
  });
  const rename = useRenameDocument(workspaceId, documents, controllers);
  const duplicate = useDuplicateDocument(workspaceId, documents, controllers);
  const remove = useRemoveDocument(workspaceId, documents, controllers);
  return { list, upload, download, rename, duplicate, remove, documents };
}
