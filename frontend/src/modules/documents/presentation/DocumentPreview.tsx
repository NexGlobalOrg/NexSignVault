import { Button, Dialog, Skeleton } from "@nex-ui/react";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useEffect, useState } from "react";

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
 * Translation key for the preview close action and dialog close label.
 *
 * @remarks
 * The toggle and dialog share one key so their labels remain consistent.
 *
 */
const PREVIEW_CLOSE_KEY = "secondary:documents.previewClose";

/**
 * Inputs for the preview page navigation controls.
 *
 * @remarks
 * Page changes stay local to the preview content.
 *
 */
interface PreviewNavigationProps {
  /**
   * Current one-based page number.
   *
   * @remarks
   * The page counter and navigation bounds use this value.
   *
   */
  readonly page: number;
  /**
   * Total pages reported by the parsed PDF.
   *
   * @remarks
   * Zero while the document is still loading.
   *
   */
  readonly pageCount: number;
  /**
   * Whether the document is still loading.
   *
   * @remarks
   * Loading shows the page-count skeleton instead of numeric text.
   *
   */
  readonly isLoading: boolean;
  /**
   * Whether the previous-page control is disabled.
   *
   * @remarks
   * Navigation cannot move before the first page.
   *
   */
  readonly isPreviousDisabled: boolean;
  /**
   * Whether the next-page control is disabled.
   *
   * @remarks
   * Navigation cannot move beyond the final page.
   *
   */
  readonly isNextDisabled: boolean;
  /**
   * Selects the previous page.
   *
   * @remarks
   * The control is disabled at the first page.
   *
   */
  readonly onPrevious: () => void;
  /**
   * Selects the next page.
   *
   * @remarks
   * The control is disabled at the final page or while loading.
   *
   */
  readonly onNext: () => void;
}

/**
 * Renders previous and next page buttons with the page count.
 *
 * @remarks
 * The live page count announces transitions and shows a skeleton while loading.
 *
 * @param props - Page number, bounds and navigation callbacks.
 *
 * @returns The preview navigation controls.
 *
 */
function PreviewNavigation(props: PreviewNavigationProps) {
  const { t } = useNexSignVaultTranslation();
  const isLoading = props.isLoading;
  return (
    <div className="document-preview-navigation">
      <Button
        disabled={props.isPreviousDisabled}
        onClick={props.onPrevious}
        type="button"
      >
        {t("secondary:documents.previewPrevious")}
      </Button>
      <span aria-live="polite" className="document-preview-page-count">
        {isLoading ? (
          <Skeleton height="0.75rem" width="5rem" />
        ) : (
          t("secondary:documents.previewPageCount", {
            page: props.page,
            total: props.pageCount,
          })
        )}
      </span>
      <Button
        disabled={props.isNextDisabled}
        onClick={props.onNext}
        type="button"
      >
        {t("secondary:documents.previewNext")}
      </Button>
    </div>
  );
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
  const pageCount = pdf?.numPages ?? 0;
  const isPreviousDisabled = isLoading || page <= 1;
  const isNextDisabled = isLoading || page >= pageCount;
  return (
    <>
      <p>{t("secondary:documents.previewAccessibility")}</p>
      <PreviewNavigation
        isNextDisabled={isNextDisabled}
        isLoading={isLoading}
        isPreviousDisabled={isPreviousDisabled}
        onNext={() => {
          setPage(page + 1);
        }}
        onPrevious={() => {
          setPage(page - 1);
        }}
        page={page}
        pageCount={pageCount}
      />
      {isLoading ? (
        <DocumentPreviewSkeleton />
      ) : (
        <PdfPageCanvas document={pdf} key={page} pageNumber={page} />
      )}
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
  const previewTitle = t("secondary:documents.previewTitle", {
    name: props.item.name,
  });
  return (
    <>
      <Button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t("secondary:documents.previewAccessible", {
          name: props.item.name,
        })}
        onClick={() => {
          setOpen(!isOpen);
        }}
        type="button"
        variant="ghost"
      >
        {t(isOpen ? PREVIEW_CLOSE_KEY : "secondary:documents.previewOpen")}
      </Button>
      <Dialog
        closeLabel={t(PREVIEW_CLOSE_KEY)}
        onOpenChange={(nextOpen) => {
          const isClosing = !nextOpen;
          if (isClosing) setOpen(false);
        }}
        open={isOpen}
        size="lg"
        title={previewTitle}
      >
        {isOpen ? (
          <PreviewContent
            {...props}
            key={`${props.item.id}:${props.item.size}`}
          />
        ) : null}
      </Dialog>
    </>
  );
}
