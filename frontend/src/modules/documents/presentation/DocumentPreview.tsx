import { Button } from "@nex-ui/react";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useEffect, useId, useState } from "react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { DocumentPort } from "@/modules/documents/application/document-port.js";
import { DocumentPreviewSkeleton } from "@/modules/documents/presentation/DocumentPreviewSkeleton.js";
import { PdfPageCanvas } from "@/modules/documents/presentation/PdfPageCanvas.js";

import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import type * as pdfJs from "pdfjs-dist";

/**
 * Preview state owned by the active document panel.
 *
 * @remarks
 * Failed parsing never exposes a partially loaded document as success.
 *
 */
interface PreviewState {
  /**
   * Parsed PDF, available only after successful loading.
   *
   * @remarks
   * The preview owns its lifetime and closes it on unmount.
   *
   */
  readonly document: PDFDocumentProxy | null;
  /**
   * Whether the content request or PDF parser failed.
   *
   * @remarks
   * Failure is shown instead of an empty or fabricated page.
   *
   */
  readonly isError: boolean;
}

/**
 * Reads cancellation after asynchronous operations have yielded.
 *
 * @remarks
 * A signal can change while a request or renderer is pending.
 *
 * @param signal - Preview-owned cancellation signal.
 *
 * @returns Whether the preview has been closed.
 *
 */
function isPreviewCancelled(signal: AbortSignal): boolean {
  return signal.aborted;
}

/**
 * Starts parsing bytes with local worker and support assets.
 *
 * @remarks
 * Interactive XFA forms remain disabled and parse errors are surfaced.
 *
 * @param pdfjs - Loaded PDF.js module.
 *
 * @param bytes - Original validated document content.
 *
 * @returns A task that the preview must destroy when it closes.
 *
 */
function startPdfLoading(
  pdfjs: typeof pdfJs,
  bytes: ArrayBuffer,
): PDFDocumentLoadingTask {
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const base = new URL(import.meta.env.BASE_URL, window.location.href);
  const assets = new URL("pdfjs/", base);
  return pdfjs.getDocument({
    data: new Uint8Array(bytes),
    cMapUrl: new URL("cmaps/", assets).href,
    standardFontDataUrl: new URL("standard_fonts/", assets).href,
    wasmUrl: new URL("wasm/", assets).href,
    enableXfa: false,
    stopAtErrors: true,
  });
}

/**
 * Loads original document bytes and releases PDF.js resources on unmount.
 *
 * @remarks
 * Closing the panel aborts the HTTP request and destroys its PDF worker task.
 *
 * @param documentId - Scoped identifier of the document being previewed.
 *
 * @param documents - Application-owned document operations.
 *
 * @param expectedSize - Validated byte count from the collection.
 *
 * @returns Loading, error, or loaded PDF state.
 *
 */
function usePdfDocument(
  documentId: string,
  documents: DocumentPort,
  expectedSize: number,
): PreviewState {
  const [state, setState] = useState<PreviewState>({
    document: null,
    isError: false,
  });
  useEffect(() => {
    const controller = new AbortController();
    let task: PDFDocumentLoadingTask | undefined;
    /**
     * Fetches and parses this preview's original bytes.
     *
     * @remarks
     * Cancellation prevents updates after the panel has closed.
     *
     * @returns A promise that settles after loading or reporting failure.
     *
     */
    async function load(): Promise<void> {
      try {
        const content = await documents.download(documentId, controller.signal);
        const hasWrongSize = content.size !== expectedSize;
        if (hasWrongSize)
          throw new Error("PDF content size does not match metadata.");
        const bytes = await content.arrayBuffer();
        const pdfjs = await import("pdfjs-dist");
        const isCancelled = isPreviewCancelled(controller.signal);
        if (isCancelled) return;
        task = startPdfLoading(pdfjs, bytes);
        const document = await task.promise;
        const isStillOpen = !isPreviewCancelled(controller.signal);
        if (isStillOpen) setState({ isError: false, document });
      } catch (error) {
        const isStillOpen = !isPreviewCancelled(controller.signal);
        if (isStillOpen) {
          console.error("Unable to load PDF preview.", error);
          setState({ document: null, isError: true });
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      const loadingTask = task;
      const hasTask = loadingTask !== undefined;
      if (hasTask) {
        void loadingTask.destroy().catch((error: unknown) => {
          console.error("Unable to release PDF preview.", error);
        });
      }
    };
  }, [documentId, documents, expectedSize]);
  return state;
}

/**
 * Loads and navigates the selected document inside its expanded panel.
 *
 * @remarks
 * Each page uses a separate canvas so cancelled renders cannot share it.
 *
 * @param root0 - Scoped document and API port.
 *
 * @param root0.item - Metadata for the selected PDF.
 *
 * @param root0.documents - Application-owned document operations.
 *
 * @returns Preview feedback or page navigation and canvas.
 *
 */
function PreviewContent({ item, documents }: PreviewProps) {
  const { t } = useNexSignVaultTranslation();
  const preview = usePdfDocument(item.id, documents, item.size);
  const [page, setPage] = useState(1);
  const isError = preview.isError;
  if (isError)
    return <p role="alert">{t("secondary:documents.previewError")}</p>;
  const pdf = preview.document;
  const isLoading = pdf === null;
  if (isLoading) return <DocumentPreviewSkeleton />;
  return (
    <>
      <p>{t("secondary:documents.previewAccessibility")}</p>
      <div className="document-preview-navigation">
        <Button
          disabled={page <= 1}
          onClick={() => {
            setPage(page - 1);
          }}
          type="button"
        >
          {t("secondary:documents.previewPrevious")}
        </Button>
        <span aria-live="polite">
          {t("secondary:documents.previewPageCount", {
            page,
            total: pdf.numPages,
          })}
        </span>
        <Button
          disabled={page >= pdf.numPages}
          onClick={() => {
            setPage(page + 1);
          }}
          type="button"
        >
          {t("secondary:documents.previewNext")}
        </Button>
      </div>
      <PdfPageCanvas document={pdf} key={page} pageNumber={page} />
    </>
  );
}

/**
 * Dependencies for a single document preview.
 *
 * @remarks
 * The port owns HTTP and workspace scope independently of presentation.
 *
 */
interface PreviewProps {
  /**
   * Metadata identifying the stored document.
   *
   * @remarks
   * The original bytes are requested only after opening the panel.
   *
   */
  readonly item: DocumentMetadata;
  /**
   * Workspace-scoped document operations.
   *
   * @remarks
   * The preview uses the same content operation as download.
   *
   */
  readonly documents: DocumentPort;
}

/**
 * Toggles an inline PDF preview for a single workspace document.
 *
 * @remarks
 * Closing removes the preview and cancels its pending operations.
 *
 * @param props - Document metadata and application port.
 *
 * @returns An expandable preview control and its content.
 *
 */
export function DocumentPreview(props: PreviewProps) {
  const { t } = useNexSignVaultTranslation();
  const [isOpen, setOpen] = useState(false);
  const panelId = useId();
  return (
    <>
      <Button
        aria-controls={isOpen ? panelId : undefined}
        aria-expanded={isOpen}
        aria-label={t("secondary:documents.previewAccessible", {
          name: props.item.name,
          id: props.item.id,
        })}
        onClick={() => {
          setOpen(!isOpen);
        }}
        type="button"
      >
        {t(
          isOpen
            ? "secondary:documents.previewClose"
            : "secondary:documents.previewOpen",
        )}
      </Button>
      {isOpen && (
        <section
          aria-label={t("secondary:documents.previewTitle", {
            name: props.item.name,
            id: props.item.id,
          })}
          className="document-preview"
          id={panelId}
        >
          <PreviewContent
            {...props}
            key={`${props.item.id}:${props.item.size}`}
          />
        </section>
      )}
    </>
  );
}
