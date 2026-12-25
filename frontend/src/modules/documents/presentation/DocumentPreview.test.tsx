import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { DocumentPort } from "@/modules/documents/application/document-port.js";
import {
  createDocumentTestPort,
  documentFixture,
} from "@/modules/documents/presentation/document-test-support.js";
import { DocumentPreview } from "@/modules/documents/presentation/DocumentPreview.js";

import type { PDFPageProxy } from "pdfjs-dist";

/**
 * Maximum permitted preview canvas side in pixels.
 *
 * @remarks
 * Oversized pages must be scaled down before allocating their canvases.
 *
 */
const MAX_CANVAS_SIDE = 4096;

/**
 * Dimensions of an oversized test page before preview scaling.
 *
 * @remarks
 * Its larger height determines the maximum canvas side.
 *
 */
const PAGE_DIMENSIONS = { width: 8000, height: 10000 };

/**
 * Number of pages supplied by the isolated renderer.
 *
 * @remarks
 * The second page exercises navigation boundaries.
 *
 */
const PAGE_COUNT = 2;

/**
 * Translation key identifying the preview action in the isolated test.
 *
 * @remarks
 * The mocked translation hook returns keys as accessible names.
 *
 */
const PREVIEW_ACTION = `secondary:documents.previewAccessible ${documentFixture.id}`;

/**
 * Translation key for a preview failure.
 *
 * @remarks
 * Transport, parsing and rendering failures are all visible to the user.
 *
 */
const PREVIEW_ERROR = "secondary:documents.previewError";

/**
 * Accessible label identifying the pending PDF preview.
 *
 * @remarks
 * The isolated translation hook returns this key unchanged.
 *
 */
const PREVIEW_LOADING = "secondary:documents.previewLoading";

/**
 * Isolated PDF.js collaborators used without a browser PDF engine.
 *
 * @remarks
 * Individual tests configure page and loading outcomes explicitly.
 *
 */
const pdf = vi.hoisted(() => ({
  getDocument: vi.fn(),
  getPage: vi.fn(),
  getViewport: vi.fn(),
  renderPage: vi.fn(),
  cancel: vi.fn(),
  destroy: vi.fn(),
  workerOptions: { workerSrc: "" },
}));

vi.mock("pdfjs-dist", () => ({
  ["GlobalWorkerOptions"]: pdf.workerOptions,
  getDocument: pdf.getDocument,
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
    translateErrorCode: (code: string) => code,
  }),
}));

/**
 * Creates a PDF-like blob with readable bytes in the isolated DOM.
 *
 * @remarks
 * Parsing is controlled by the PDF.js mock, not by this short fixture.
 *
 * @returns Blob with the exact byte count recorded in fixture metadata.
 *
 */
function createContent() {
  return Object.assign(new Blob(["%PDF-"], { type: "application/pdf" }), {
    arrayBuffer: () =>
      Promise.resolve(new TextEncoder().encode("%PDF-").buffer),
  });
}

/**
 * Models a content request that settles only when cancelled.
 *
 * @remarks
 * The preview owns the signal and aborts it on close.
 *
 * @param args - Document identifier and cancellation signal.
 *
 * @returns A promise rejected when the caller aborts.
 *
 */
function waitForContentAbort(
  ...args: Parameters<DocumentPort["download"]>
): ReturnType<DocumentPort["download"]> {
  const signal = args[1];
  return new Promise((...callbacks) => {
    const reject = callbacks[1];
    signal.addEventListener("abort", () => {
      reject(new DOMException("cancelled", "AbortError"));
    });
  });
}

beforeEach(() => {
  pdf.getPage.mockResolvedValue({
    getViewport: pdf.getViewport,
    render: pdf.renderPage,
  });
  pdf.getViewport.mockImplementation(
    ({ scale }: NonNullable<Parameters<PDFPageProxy["getViewport"]>[0]>) => ({
      width: PAGE_DIMENSIONS.width * scale,
      height: PAGE_DIMENSIONS.height * scale,
    }),
  );
  pdf.renderPage.mockReturnValue({
    promise: Promise.resolve(),
    cancel: pdf.cancel,
  });
  pdf.destroy.mockResolvedValue(undefined);
  pdf.getDocument.mockReturnValue({
    promise: Promise.resolve({ numPages: PAGE_COUNT, getPage: pdf.getPage }),
    destroy: pdf.destroy,
  });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

it("loads original bytes, bounds the canvas, navigates pages and releases the document", async () => {
  const documents = createDocumentTestPort();
  documents.download.mockResolvedValue(createContent());
  const user = userEvent.setup();
  render(<DocumentPreview documents={documents} item={documentFixture} />);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  const next = await screen.findByRole("button", {
    name: "secondary:documents.previewNext",
  });
  const canvas = await screen.findByRole("img", {
    name: "secondary:documents.previewPageImage",
  });
  expect(
    screen.queryByRole("region", { name: PREVIEW_LOADING }),
  ).not.toBeInTheDocument();
  await waitFor(() => {
    expect(canvas).toHaveAttribute("height", String(MAX_CANVAS_SIDE));
  });
  expect(documents.download).toHaveBeenCalledWith(
    documentFixture.id,
    expect.any(AbortSignal),
  );
  expect(pdf.getDocument).toHaveBeenCalledWith(
    expect.objectContaining({ enableXfa: false, stopAtErrors: true }),
  );
  await user.click(next);
  await waitFor(() => {
    expect(pdf.getPage).toHaveBeenCalledWith(PAGE_COUNT);
  });
  expect(next).toBeDisabled();
  await user.click(
    screen.getByRole("button", { name: "secondary:documents.previewPrevious" }),
  );
  expect(pdf.getPage).toHaveBeenCalledWith(1);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(pdf.destroy).toHaveBeenCalledOnce();
});

it("reports content retrieval and size mismatch failures without starting the parser", async () => {
  const documents = createDocumentTestPort();
  documents.download.mockResolvedValue(new Blob(["bad"]));
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const user = userEvent.setup();
  render(<DocumentPreview documents={documents} item={documentFixture} />);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(await screen.findByRole("alert")).toHaveTextContent(PREVIEW_ERROR);
  expect(
    screen.queryByRole("region", { name: PREVIEW_LOADING }),
  ).not.toBeInTheDocument();
  expect(pdf.getDocument).not.toHaveBeenCalled();
  expect(log).toHaveBeenCalledOnce();
});

it("reports invalid PDFs and destroys the failed loading task", async () => {
  const documents = createDocumentTestPort();
  documents.download.mockResolvedValue(createContent());
  pdf.getDocument.mockImplementation(() => ({
    promise: Promise.reject(new Error("invalid PDF")),
    destroy: pdf.destroy,
  }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const user = userEvent.setup();
  render(<DocumentPreview documents={documents} item={documentFixture} />);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(await screen.findByRole("alert")).toHaveTextContent(PREVIEW_ERROR);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(pdf.destroy).toHaveBeenCalledOnce();
});

it("aborts pending content retrieval when the preview closes", async () => {
  const documents = createDocumentTestPort();
  documents.download.mockImplementation(waitForContentAbort);
  const user = userEvent.setup();
  render(<DocumentPreview documents={documents} item={documentFixture} />);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(screen.getByRole("region", { name: PREVIEW_LOADING })).toHaveAttribute(
    "aria-busy",
    "true",
  );
  const signal = documents.download.mock.calls[0]?.[1];
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(signal?.aborted).toBe(true);
  expect(pdf.getDocument).not.toHaveBeenCalled();
});

it("reports page rendering failures instead of showing a successful preview", async () => {
  const documents = createDocumentTestPort();
  documents.download.mockResolvedValue(createContent());
  pdf.getPage.mockRejectedValue(new Error("page failure"));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const user = userEvent.setup();
  render(<DocumentPreview documents={documents} item={documentFixture} />);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(await screen.findByRole("alert")).toHaveTextContent(PREVIEW_ERROR);
});

it("cancels the active page render when the preview closes", async () => {
  const documents = createDocumentTestPort();
  documents.download.mockResolvedValue(createContent());
  pdf.renderPage.mockReturnValue({
    promise: new Promise(() => undefined),
    cancel: pdf.cancel,
  });
  const user = userEvent.setup();
  const view = render(
    <DocumentPreview documents={documents} item={documentFixture} />,
  );
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  await waitFor(() => {
    expect(pdf.renderPage).toHaveBeenCalledOnce();
  });
  expect(screen.getByRole("region", { name: PREVIEW_LOADING })).toHaveAttribute(
    "aria-busy",
    "true",
  );
  expect(view.container.querySelector("canvas")).toHaveAttribute("hidden");
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(pdf.cancel).toHaveBeenCalledOnce();
  expect(pdf.destroy).toHaveBeenCalledOnce();
});

it("reports invalid page dimensions without allocating a canvas", async () => {
  const documents = createDocumentTestPort();
  documents.download.mockResolvedValue(createContent());
  pdf.getViewport.mockReturnValue({ width: Infinity, height: 1 });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const user = userEvent.setup();
  render(<DocumentPreview documents={documents} item={documentFixture} />);
  await user.click(screen.getByRole("button", { name: PREVIEW_ACTION }));
  expect(await screen.findByRole("alert")).toHaveTextContent(PREVIEW_ERROR);
  expect(pdf.renderPage).not.toHaveBeenCalled();
});
