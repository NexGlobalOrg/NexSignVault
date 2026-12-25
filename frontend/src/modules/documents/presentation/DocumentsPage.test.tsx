import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import {
  DocumentRequestError,
  type DocumentPort,
} from "@/modules/documents/application/document-port.js";
import {
  createDocumentCollectionFixture,
  createEmptyDocumentCollection,
  createDocumentTestPort as createPort,
  documentFixture as DOCUMENT,
  renderDocumentTestPage as renderPage,
} from "@/modules/documents/presentation/document-test-support.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Short PDF-like payload used by the document port fixtures.
 *
 * @remarks
 * It tests byte transport rather than complete PDF validity.
 *
 */
const PDF_BYTES = "%PDF-";

/**
 * Localized key shown for an empty document collection.
 *
 * @remarks
 * The translation mock returns keys directly.
 *
 */
const EMPTY_LABEL = "secondary:documents.empty";

/**
 * Collection fetch count after a retry or successful upload.
 *
 * @remarks
 * Each case starts with one request followed by one refresh.
 *
 */
const REFRESHED_LIST_CALLS = 2;

/**
 * Browser API object URL fixture.
 *
 * @remarks
 * Browser download tests revoke this fixture.
 *
 */
const OBJECT_URL = "blob:document";

/**
 * Accessible label supplied to the file picker by the translation mock.
 *
 * @remarks
 * Both initial and repeated selection use the same control.
 *
 */
const PICKER_LABEL = "secondary:documents.uploadDropzoneLabel";

/**
 * Accessible label for submitting the selected upload batch.
 *
 * @remarks
 * The translation mock returns the same key used by the document page.
 *
 */
const UPLOAD_LABEL = "secondary:documents.uploadSubmit";

/**
 * Accessible actions for the destructive document confirmation flow.
 *
 * @remarks
 * The mocked translator keeps keys and the stable document ID visible.
 *
 */
const DELETE_LABELS = {
  action: `secondary:documents.deleteAccessible ${DOCUMENT.id}`,
  cancel: "secondary:documents.cancelDelete",
  confirm: "secondary:documents.confirmDelete",
} as const;
/**
 * Number of confirm submissions in the failed-then-successful delete scenario.
 *
 * @remarks
 * One request fails before the retry succeeds.
 *
 */
const DELETE_ATTEMPTS = 2;

/**
 * Translation keys exposed by the mocked document name editor.
 *
 * @remarks
 * Tests query the same accessible labels used by the real translations.
 *
 */
const RENAME_LABELS = {
  action: `secondary:documents.renameAccessible ${DOCUMENT.id}`,
  field: "secondary:documents.renameName",
  save: "secondary:documents.saveName",
  invalid: "secondary:documents.invalidName",
} as const;

/**
 * Waits for cancellation of a document upload.
 *
 * @remarks
 * The promise models an outstanding request without accessing a server.
 *
 * @param args - File and caller-owned abort signal.
 *
 * @returns A promise that rejects when the signal is aborted.
 *
 */
function waitForUploadAbort(
  ...args: Parameters<DocumentPort["upload"]>
): ReturnType<DocumentPort["upload"]> {
  const signal = args[1];
  return new Promise((...callbacks) => {
    const reject = callbacks[1];
    signal.addEventListener("abort", () => {
      reject(new DOMException("cancelled", "AbortError"));
    });
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("validates a name and refreshes the collection after renaming", async () => {
  const documents = createPort();
  const updated = { ...DOCUMENT, name: "updated.pdf" };
  documents.list
    .mockResolvedValueOnce({ items: [DOCUMENT] })
    .mockResolvedValue({ items: [updated] });
  documents.rename.mockResolvedValue(updated);
  const user = userEvent.setup();
  renderPage(documents);
  await screen.findByText(DOCUMENT.name);
  await user.click(screen.getByRole("button", { name: RENAME_LABELS.action }));
  const input = screen.getByLabelText(RENAME_LABELS.field);
  expect(input).toHaveFocus();
  await user.clear(input);
  await user.type(input, "   ");
  await user.click(screen.getByRole("button", { name: RENAME_LABELS.save }));
  expect(screen.getByRole("alert")).toHaveTextContent(RENAME_LABELS.invalid);
  expect(input).toHaveAccessibleDescription(RENAME_LABELS.invalid);
  expect(documents.rename).not.toHaveBeenCalled();
  await user.clear(input);
  await user.type(input, updated.name);
  await user.click(screen.getByRole("button", { name: RENAME_LABELS.save }));
  expect(await screen.findByText(updated.name)).toBeTruthy();
  expect(documents.rename).toHaveBeenCalledWith(
    DOCUMENT.id,
    updated.name,
    expect.any(AbortSignal),
  );
  expect(documents.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
});

it("keeps a failed rename editable and restores focus on cancellation", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue({ items: [DOCUMENT] });
  documents.rename.mockRejectedValue(
    new DocumentRequestError({
      errorCode: frontendErrorCodes.networkError,
      fieldErrors: [],
    }),
  );
  const user = userEvent.setup();
  renderPage(documents);
  const renameLabel = RENAME_LABELS.action;
  await user.click(await screen.findByRole("button", { name: renameLabel }));
  const input = screen.getByLabelText(RENAME_LABELS.field);
  await user.clear(input);
  await user.type(input, "retry.pdf");
  await user.click(screen.getByRole("button", { name: RENAME_LABELS.save }));
  const alerts = await screen.findAllByRole("alert");
  expect(
    alerts.some((alert) => {
      const alertText = alert.textContent;
      const hasNetworkError = alertText.includes(
        frontendErrorCodes.networkError,
      );
      return hasNetworkError;
    }),
  ).toBe(true);
  expect(input).toHaveValue("retry.pdf");
  await waitFor(() => {
    expect(input).toHaveFocus();
  });
  await user.click(
    screen.getByRole("button", { name: "secondary:documents.cancelRename" }),
  );
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("button", { name: renameLabel })).toHaveFocus();
  expect(documents.list).toHaveBeenCalledTimes(1);
});

it("requires confirmation and refreshes the collection after deletion", async () => {
  const documents = createPort();
  documents.list
    .mockResolvedValueOnce({ items: [DOCUMENT] })
    .mockResolvedValue(createEmptyDocumentCollection());
  documents.remove.mockResolvedValue(undefined);
  const user = userEvent.setup();
  renderPage(documents);
  await screen.findByText(DOCUMENT.name);

  await user.click(screen.getByRole("button", { name: DELETE_LABELS.action }));
  expect(await screen.findByRole("alertdialog")).toBeTruthy();
  expect(documents.remove).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: DELETE_LABELS.cancel }));
  expect(documents.remove).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: DELETE_LABELS.action }));
  await user.click(screen.getByRole("button", { name: DELETE_LABELS.confirm }));

  await waitFor(() => {
    expect(documents.remove).toHaveBeenCalledWith(
      DOCUMENT.id,
      expect.any(AbortSignal),
    );
    expect(documents.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  await waitFor(() => {
    expect(screen.queryByText(DOCUMENT.name)).toBeNull();
  });
});

it("keeps deletion confirmation open after a recoverable failure", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue({ items: [DOCUMENT] });
  documents.remove
    .mockRejectedValueOnce(
      new DocumentRequestError({
        errorCode: frontendErrorCodes.networkError,
        fieldErrors: [],
      }),
    )
    .mockResolvedValue(undefined);
  const user = userEvent.setup();
  renderPage(documents);

  await user.click(
    await screen.findByRole("button", { name: DELETE_LABELS.action }),
  );
  const confirmButton = screen.getByRole("button", {
    name: DELETE_LABELS.confirm,
  });
  await user.click(confirmButton);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    frontendErrorCodes.networkError,
  );
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: DELETE_LABELS.confirm }));
  await waitFor(() => {
    expect(documents.remove).toHaveBeenCalledTimes(DELETE_ATTEMPTS);
  });
});

it("uploads a selected file and refreshes the workspace collection", async () => {
  const documents = createPort();
  documents.list
    .mockResolvedValueOnce(createEmptyDocumentCollection())
    .mockResolvedValue(createDocumentCollectionFixture([DOCUMENT]));
  documents.upload.mockResolvedValue(DOCUMENT);
  const user = userEvent.setup();
  const { onSearch } = renderPage(documents);
  expect(await screen.findByText(EMPTY_LABEL)).toBeTruthy();
  const file = new File([PDF_BYTES], DOCUMENT.name, {
    type: DOCUMENT.contentType,
  });

  await user.upload(screen.getByLabelText(PICKER_LABEL), file);
  expect(screen.getByText(DOCUMENT.name)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  expect(await screen.findByText(DOCUMENT.name)).toBeTruthy();
  expect(documents.upload).toHaveBeenCalledWith(file, expect.any(AbortSignal));
  expect(documents.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  fireEvent.change(screen.getByLabelText("secondary:documents.search"), {
    target: { value: "query" },
  });
  expect(onSearch).toHaveBeenCalledWith("query");
});

it("reports a list failure and retries without substituting demo data", async () => {
  const documents = createPort();
  documents.list
    .mockRejectedValueOnce(
      new DocumentRequestError({
        errorCode: frontendErrorCodes.networkError,
        fieldErrors: [],
      }),
    )
    .mockResolvedValue({ items: [] });
  renderPage(documents);

  const alerts = await screen.findAllByRole("alert");
  expect(
    alerts.some((alert) => {
      const alertText = alert.textContent;
      const hasNetworkError = alertText.includes(
        frontendErrorCodes.networkError,
      );
      return hasNetworkError;
    }),
  ).toBe(true);
  fireEvent.click(
    screen.getByRole("button", { name: "secondary:documents.retry" }),
  );
  expect(await screen.findByText(EMPTY_LABEL)).toBeTruthy();
  expect(documents.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
});

it("filters loaded records and starts a download using the returned bytes", async () => {
  const documents = createPort();
  const content = new Blob([PDF_BYTES], { type: DOCUMENT.contentType });
  documents.list.mockResolvedValue({ items: [DOCUMENT] });
  documents.download.mockResolvedValue(content);
  const createObjectURL = vi.fn(() => OBJECT_URL);
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.isConnected).toBe(true);
      expect(this.download).toBe(DOCUMENT.name);
    });
  renderPage(documents, "AGREEMENT");

  fireEvent.click(await screen.findByRole("button", { name: /agreement.pdf/ }));
  await waitFor(() => {
    expect(click).toHaveBeenCalledOnce();
  });
  expect(document.querySelector(`a[download="${DOCUMENT.name}"]`)).toBeNull();
  expect(createObjectURL).toHaveBeenCalledWith(content);
  expect(documents.download).toHaveBeenCalledWith(
    DOCUMENT.id,
    expect.any(AbortSignal),
  );
  await waitFor(
    () => {
      expect(revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
    },
    { timeout: 2_000 },
  );
});

it("shows a search-specific empty result instead of an unrelated row", async () => {
  const documents = createPort();
  documents.list.mockImplementation((query) => {
    const matchesDocument =
      query.search === undefined ||
      DOCUMENT.name
        .toLocaleLowerCase()
        .includes(query.search.toLocaleLowerCase());
    const items = matchesDocument ? [DOCUMENT] : [];
    const hasItems = items.length > 0;
    return Promise.resolve({
      items,
      page: query.page,
      pageSize: query.pageSize,
      totalItems: items.length,
      totalPages: hasItems ? 1 : 0,
    });
  });
  renderPage(documents, "no matching document");

  expect(await screen.findByText("secondary:documents.noMatches")).toBeTruthy();
  expect(screen.queryByText(DOCUMENT.name)).toBeNull();
});

it("aborts an in-flight upload when the library unmounts", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue({ items: [] });
  documents.upload.mockImplementation(waitForUploadAbort);
  const user = userEvent.setup();
  const view = renderPage(documents);
  const file = new File([PDF_BYTES], DOCUMENT.name, {
    type: DOCUMENT.contentType,
  });
  await user.upload(screen.getByLabelText(PICKER_LABEL), file);
  await user.click(screen.getByRole("button", { name: UPLOAD_LABEL }));
  await waitFor(() => {
    expect(documents.upload).toHaveBeenCalledOnce();
  });
  const signal = documents.upload.mock.calls[0]?.[1];
  expect(signal?.aborted).toBe(false);

  view.unmount();
  expect(signal?.aborted).toBe(true);
});
