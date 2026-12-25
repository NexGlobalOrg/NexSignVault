import { useEffect, useRef, useState } from "react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { DocumentPreviewSkeleton } from "@/modules/documents/presentation/DocumentPreviewSkeleton.js";

import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";

/**
 * Maximum width or height of a preview canvas in pixels.
 *
 * @remarks
 * The viewport is scaled down proportionally before allocating the canvas.
 *
 */
const MAX_CANVAS_SIDE = 4096;

/**
 * Creates a proportionally bounded viewport for one PDF page.
 *
 * @remarks
 * Oversized pages are scaled down before allocating canvas memory.
 *
 * @param page - Parsed PDF page.
 *
 * @returns A viewport no larger than the configured maximum side.
 *
 * @throws {Error} When the PDF supplies invalid page dimensions.
 *
 */
function createPreviewViewport(page: PDFPageProxy) {
  const initial = page.getViewport({ scale: 1 });
  const scale = Math.min(
    1,
    MAX_CANVAS_SIDE / initial.width,
    MAX_CANVAS_SIDE / initial.height,
  );
  const isInvalid = !Number.isFinite(scale) || scale <= 0;
  if (isInvalid) throw new Error("Invalid PDF page dimensions.");
  return page.getViewport({ scale });
}

/**
 * Starts a page render and cancels it when its canvas unmounts.
 *
 * @remarks
 * Failures are reported only while the page remains mounted.
 *
 * @param pdf - Parsed PDF document.
 *
 * @param pageNumber - One-based selected page.
 *
 * @returns Canvas reference and rendering state.
 *
 */
function usePdfPage(pdf: PDFDocumentProxy, pageNumber: number) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  useEffect(() => {
    const controller = new AbortController();
    let renderTask: RenderTask | undefined;
    /**
     * Resolves the selected page and draws it into the mounted canvas.
     *
     * @remarks
     * The abort signal prevents updates after an asynchronous cancellation.
     *
     * @returns A promise that settles after rendering or reporting failure.
     *
     */
    async function render(): Promise<void> {
      try {
        const page = await pdf.getPage(pageNumber);
        controller.signal.throwIfAborted();
        const canvas = canvasRef.current;
        const isMissingCanvas = canvas === null;
        if (isMissingCanvas) throw new Error("Preview canvas is unavailable.");
        const viewport = createPreviewViewport(page);
        canvas.width = Math.min(MAX_CANVAS_SIDE, Math.ceil(viewport.width));
        canvas.height = Math.min(MAX_CANVAS_SIDE, Math.ceil(viewport.height));
        renderTask = page.render({ canvas, viewport });
        await renderTask.promise;
        controller.signal.throwIfAborted();
        setStatus("ready");
      } catch (error) {
        const isCancelled = controller.signal.aborted;
        if (!isCancelled) {
          console.error("Unable to render PDF preview.", error);
          setStatus("error");
        }
      }
    }
    void render();
    return () => {
      controller.abort();
      renderTask?.cancel();
    };
  }, [pdf, pageNumber]);
  return { canvasRef, status };
}

/**
 * Renders one PDF page and cancels outstanding work when it is replaced.
 *
 * @remarks
 * The canvas is a visual preview and does not expose the document's text.
 *
 * @param root0 - Loaded PDF and selected page.
 *
 * @param root0.document - PDF.js document owned by the preview.
 *
 * @param root0.pageNumber - One-based page number.
 *
 * @returns A canvas with loading or failure feedback.
 *
 */
export function PdfPageCanvas({
  document: pdf,
  pageNumber,
}: {
  /**
   * Loaded PDF document.
   *
   * @remarks
   * Its parent owns destruction when the preview closes.
   *
   */
  readonly document: PDFDocumentProxy;
  /**
   * One-based page selected by the user.
   *
   * @remarks
   * Navigation bounds this value to the document page count.
   *
   */
  readonly pageNumber: number;
}) {
  const { t } = useNexSignVaultTranslation();
  const { canvasRef, status } = usePdfPage(pdf, pageNumber);
  const isLoading = status === "loading";
  const isError = status === "error";
  const isNotReady = status !== "ready";
  return (
    <>
      {isLoading && <DocumentPreviewSkeleton />}
      {isError && <p role="alert">{t("secondary:documents.previewError")}</p>}
      <canvas
        aria-hidden={isNotReady}
        aria-label={t("secondary:documents.previewPageImage", {
          page: pageNumber,
        })}
        className="document-preview-canvas"
        hidden={isNotReady}
        ref={canvasRef}
        role="img"
      />
    </>
  );
}
