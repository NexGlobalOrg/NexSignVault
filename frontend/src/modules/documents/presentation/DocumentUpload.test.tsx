import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { documentConstraints } from "@nexsignvault/validation/documents";

import { DocumentRequestError } from "@/modules/documents/application/document-port.js";
import {
  createDocumentCollectionFixture as createCollection,
  createDocumentTestPort as createPort,
  createEmptyDocumentCollection as createEmptyCollection,
  documentFixture as DOCUMENT,
  renderDocumentTestPage as renderPage,
  waitForUploadAbort,
} from "@/modules/documents/presentation/document-test-support.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Short PDF-like payload for testing byte-independent upload presentation.
 *
 * @remarks
 * The server port is mocked, so this fixture only needs a PDF media type.
 *
 */
const PDF_BYTES = "%PDF-";

/**
 * File name used by upload queue cancellation tests.
 *
 * @remarks
 * The same pending file is selected and inspected after cancellation.
 *
 */
const PENDING_FILE_NAME = "pending.pdf";

/**
 * Translated accessible name for the file input.
 *
 * @remarks
 * The test translation layer returns this key directly.
 *
 */
const PICKER_LABEL = "secondary:documents.uploadDropzoneLabel";

/**
 * Translation key for invalid file feedback.
 *
 * @remarks
 * The test translation layer returns this key directly.
 *
 */
const REJECTED_LABEL = "secondary:documents.uploadRejected";

/**
 * Translated accessible name for submitting selected files.
 *
 * @remarks
 * The test translation layer returns this key directly.
 *
 */
const UPLOAD_LABEL = "secondary:documents.uploadSubmit";

/**
 * Translation key announced after a successful batch.
 *
 * @remarks
 * The test translation layer returns this key directly.
 *
 */
const UPLOAD_SUCCESS_LABEL = "secondary:documents.uploadSuccessDescription";

/**
 * Translation keys for cancellation controls and feedback.
 *
 * @remarks The translation mock exposes these keys as accessible text.
 *
 */
const UPLOAD_CANCELLATION_LABELS = {
  action: "secondary:documents.uploadCancel",
  status: "secondary:documents.uploadCancelled",
} as const;

/**
 * Number of attempts made by the retry case.
 *
 * @remarks
 * The first request fails and the next request succeeds.
 *
 */
const UPLOAD_ATTEMPTS = 2;

/**
 * Locates the native label that owns the public file input.
 *
 * @remarks
 * Drop events target the same label surface users see in the document page.
 *
 * @returns The rendered Nex UI dropzone label.
 *
 * @throws {Error} When the input is not composed inside a label.
 *
 */
function getDropzone(): HTMLLabelElement {
  const dropzone = screen.getByLabelText(PICKER_LABEL).closest("label");
  if (dropzone === null) {
    throw new Error("The document file input must be inside its dropzone.");
  }
  return dropzone;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("reports upload failures and allows the same file to be selected again", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createEmptyCollection());
  documents.upload
    .mockRejectedValueOnce(
      new DocumentRequestError({
        errorCode: frontendErrorCodes.networkError,
        fieldErrors: [],
      }),
    )
    .mockResolvedValue(DOCUMENT);
  const user = userEvent.setup();
  renderPage(documents);
  const file = new File([PDF_BYTES], DOCUMENT.name, {
    type: DOCUMENT.contentType,
  });
  const picker = screen.getByLabelText(PICKER_LABEL);
  await user.upload(picker, file);
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    frontendErrorCodes.networkError,
  );
  await user.upload(picker, file);
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  await screen.findByText(UPLOAD_SUCCESS_LABEL);
  expect(documents.upload).toHaveBeenCalledTimes(UPLOAD_ATTEMPTS);
});

it("uploads dropped PDFs while excluding files rejected by local validation", async () => {
  const documents = createPort();
  const secondDocument = {
    ...DOCUMENT,
    id: "document-second",
    name: DOCUMENT.name,
  };
  documents.list
    .mockResolvedValueOnce(createEmptyCollection())
    .mockResolvedValue(createCollection([DOCUMENT, secondDocument]));
  documents.upload.mockImplementation((file) =>
    Promise.resolve({ ...DOCUMENT, id: file.name, name: file.name }),
  );
  const user = userEvent.setup();
  renderPage(documents);
  const firstFile = new File([PDF_BYTES], DOCUMENT.name, {
    type: DOCUMENT.contentType,
    lastModified: 1,
  });
  const secondFile = new File(["%PDF+"], secondDocument.name, {
    type: DOCUMENT.contentType,
    lastModified: 1,
  });
  const invalidFile = new File(["text"], "notes.txt", { type: "text/plain" });

  fireEvent.drop(getDropzone(), {
    dataTransfer: { files: [firstFile, secondFile, invalidFile] },
  });

  expect(screen.getByRole("alert")).toHaveTextContent(REJECTED_LABEL);
  expect(screen.getAllByText(firstFile.name)).toHaveLength(UPLOAD_ATTEMPTS);
  expect(screen.queryByText(invalidFile.name)).toBeNull();
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));

  await screen.findByText(UPLOAD_SUCCESS_LABEL);
  const uploadedFiles = documents.upload.mock.calls.map(([file]) => file);
  expect(uploadedFiles).toEqual([firstFile, secondFile]);
});

it("accepts the contract maximum and rejects files above the size limit", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createEmptyCollection());
  documents.upload.mockResolvedValue(DOCUMENT);
  const user = userEvent.setup();
  renderPage(documents);
  const allowedFile = new File(
    [new Uint8Array(documentConstraints.maximumSize)],
    "maximum.pdf",
    { type: DOCUMENT.contentType },
  );
  const oversizedFile = new File(
    [new Uint8Array(documentConstraints.maximumSize + 1)],
    "oversized.pdf",
    { type: DOCUMENT.contentType },
  );

  fireEvent.drop(getDropzone(), {
    dataTransfer: { files: [allowedFile, oversizedFile] },
  });

  expect(screen.getByRole("alert")).toHaveTextContent(REJECTED_LABEL);
  expect(screen.getByText(allowedFile.name)).toBeTruthy();
  expect(screen.queryByText(oversizedFile.name)).toBeNull();
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  await waitFor(() => {
    expect(documents.upload).toHaveBeenCalledOnce();
  });
  expect(documents.upload.mock.calls[0]?.[0]).toBe(allowedFile);
});

it("retries only files that failed in a partially successful batch", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createCollection([DOCUMENT]));
  documents.upload
    .mockResolvedValueOnce(DOCUMENT)
    .mockRejectedValueOnce(
      new DocumentRequestError({
        errorCode: frontendErrorCodes.networkError,
        fieldErrors: [],
      }),
    )
    .mockResolvedValue(DOCUMENT);
  const user = userEvent.setup();
  renderPage(documents);
  const firstFile = new File([PDF_BYTES], "first.pdf", {
    type: DOCUMENT.contentType,
  });
  const retryFile = new File([PDF_BYTES], "retry.pdf", {
    type: DOCUMENT.contentType,
  });
  await user.upload(screen.getByLabelText(PICKER_LABEL), [
    firstFile,
    retryFile,
  ]);
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    frontendErrorCodes.networkError,
  );
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  await screen.findByText(UPLOAD_SUCCESS_LABEL);

  const uploadedFiles = documents.upload.mock.calls.map(([file]) => file);
  expect(uploadedFiles).toEqual([firstFile, retryFile, retryFile]);
});

it("cancels an active batch and retains unconfirmed files after partial success", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createEmptyCollection());
  documents.upload
    .mockResolvedValueOnce(DOCUMENT)
    .mockImplementation(waitForUploadAbort);
  const user = userEvent.setup();
  renderPage(documents);
  const first = new File([PDF_BYTES], "first.pdf", {
    type: DOCUMENT.contentType,
  });
  const second = new File([PDF_BYTES], "second.pdf", {
    type: DOCUMENT.contentType,
  });
  const third = new File([PDF_BYTES], "third.pdf", {
    type: DOCUMENT.contentType,
  });
  await user.upload(screen.getByLabelText(PICKER_LABEL), [
    first,
    second,
    third,
  ]);
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  await waitFor(() => {
    expect(documents.upload).toHaveBeenCalledTimes(UPLOAD_ATTEMPTS);
  });
  const signal = documents.upload.mock.calls[1]?.[1];
  await user.click(
    screen.getByRole("button", { name: UPLOAD_CANCELLATION_LABELS.action }),
  );
  expect(signal?.aborted).toBe(true);
  expect(
    await screen.findByText(UPLOAD_CANCELLATION_LABELS.status),
  ).toBeTruthy();
  expect(screen.queryByText(first.name)).toBeNull();
  expect(screen.getByText(second.name)).toBeTruthy();
  expect(screen.getByText(third.name)).toBeTruthy();
  expect(documents.upload).toHaveBeenCalledTimes(UPLOAD_ATTEMPTS);
  expect(documents.list).toHaveBeenCalledTimes(UPLOAD_ATTEMPTS);
});

it("refreshes the collection after cancellation even without confirmed uploads", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createEmptyCollection());
  documents.upload.mockImplementation(waitForUploadAbort);
  const user = userEvent.setup();
  renderPage(documents);
  const file = new File([PDF_BYTES], PENDING_FILE_NAME, {
    type: DOCUMENT.contentType,
  });
  await user.upload(screen.getByLabelText(PICKER_LABEL), file);
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  await user.click(
    screen.getByRole("button", { name: UPLOAD_CANCELLATION_LABELS.action }),
  );
  expect(
    await screen.findByText(UPLOAD_CANCELLATION_LABELS.status),
  ).toBeTruthy();
  expect(screen.getByText(file.name)).toBeTruthy();
  expect(screen.queryByText(UPLOAD_SUCCESS_LABEL)).toBeNull();
  expect(documents.list).toHaveBeenCalledTimes(UPLOAD_ATTEMPTS);
});

it("keeps cancel before the primary upload action and omits the redundant page eyebrow", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createEmptyCollection());
  const user = userEvent.setup();
  renderPage(documents);
  expect(screen.queryByText("secondary:documents.eyebrow")).toBeNull();
  await user.upload(
    screen.getByLabelText(PICKER_LABEL),
    new File([PDF_BYTES], PENDING_FILE_NAME, { type: DOCUMENT.contentType }),
  );
  const cancel = screen.getByRole("button", {
    name: UPLOAD_CANCELLATION_LABELS.action,
  });
  const upload = screen.getByRole("button", { name: UPLOAD_LABEL });
  expect(
    cancel.compareDocumentPosition(upload) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});
