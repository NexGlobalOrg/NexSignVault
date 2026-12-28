import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { DocumentRequestError } from "@/modules/documents/application/document-port.js";
import {
  createDocumentCollectionFixture,
  createEmptyDocumentCollection,
  createDocumentTestPort as createPort,
  documentFixture as DOCUMENT,
  renderDocumentTestPage as renderPage,
  waitForUploadAbort,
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
  action: `secondary:documents.deleteAccessible ${DOCUMENT.name}`,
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
  action: `secondary:documents.renameAccessible ${DOCUMENT.name}`,
  field: `secondary:documents.renameName ${DOCUMENT.name}`,
  save: "secondary:documents.saveName",
  invalid: "secondary:documents.invalidName",
} as const;
/**
 * Accessible label for the row's contextual action menu trigger.
 *
 * @remarks
 * The mocked translator appends the document identifier.
 *
 */
const DOCUMENT_ACTIONS_TRIGGER = `secondary:documents.actionsAccessible ${DOCUMENT.name}`;
/**
 * Determines whether any rendered alert contains the network error code.
 *
 * @remarks
 * The mocked translator returns keys directly, so tests inspect alert text for
 * the normalized error code.
 *
 * @param alerts - Rendered alert elements to inspect.
 *
 * @returns Whether at least one alert reports the network error code.
 *
 */
function hasNetworkErrorAlert(alerts: readonly HTMLElement[]): boolean {
  return alerts.some((alert) => {
    const alertText = alert.textContent;
    return alertText.includes(frontendErrorCodes.networkError);
  });
}

/**
 * Creates a normalized network failure for document port scenarios.
 *
 * @remarks
 * It matches the shared transport failure shape without field errors.
 *
 * @returns A request error carrying the network error code.
 *
 */
function createNetworkError(): DocumentRequestError {
  return new DocumentRequestError({
    errorCode: frontendErrorCodes.networkError,
    fieldErrors: [],
  });
}

/**
 * Opens the contextual document action menu for the fixture document.
 *
 * @remarks
 * The returned menu is already resolved so callers can select an action.
 *
 * @param user - Testing user event API.
 *
 * @returns The opened menu element.
 *
 */
async function openDocumentActions(user: ReturnType<typeof userEvent.setup>) {
  const trigger = await screen.findByRole("button", {
    name: DOCUMENT_ACTIONS_TRIGGER,
  });
  await user.click(trigger);
  return screen.findByRole("menu", { name: DOCUMENT_ACTIONS_TRIGGER });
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
    .mockResolvedValueOnce(createDocumentCollectionFixture([DOCUMENT]))
    .mockResolvedValue(createDocumentCollectionFixture([updated]));
  documents.rename.mockResolvedValue(updated);
  const user = userEvent.setup();
  renderPage(documents);
  await screen.findByText(DOCUMENT.name);
  await openDocumentActions(user);
  await user.click(
    await screen.findByRole("menuitem", { name: RENAME_LABELS.action }),
  );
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
  documents.list.mockResolvedValue(createDocumentCollectionFixture([DOCUMENT]));
  documents.rename.mockRejectedValue(createNetworkError());
  const user = userEvent.setup();
  renderPage(documents);
  const renameLabel = RENAME_LABELS.action;
  await openDocumentActions(user);
  await user.click(await screen.findByRole("menuitem", { name: renameLabel }));
  const input = screen.getByLabelText(RENAME_LABELS.field);
  await user.clear(input);
  await user.type(input, "retry.pdf");
  await user.click(screen.getByRole("button", { name: RENAME_LABELS.save }));
  const alerts = await screen.findAllByRole("alert");
  expect(hasNetworkErrorAlert(alerts)).toBe(true);
  expect(input).toHaveValue("retry.pdf");
  await waitFor(() => {
    expect(input).toHaveFocus();
  });
  await user.click(
    screen.getByRole("button", { name: "secondary:documents.cancelRename" }),
  );
  expect(screen.queryByRole("alert")).toBeNull();
  expect(
    screen.getByRole("button", { name: DOCUMENT_ACTIONS_TRIGGER }),
  ).toHaveFocus();
  expect(documents.list).toHaveBeenCalledTimes(1);
});

it("requires confirmation and refreshes the collection after deletion", async () => {
  const documents = createPort();
  documents.list
    .mockResolvedValueOnce(createDocumentCollectionFixture([DOCUMENT]))
    .mockResolvedValue(createEmptyDocumentCollection());
  documents.remove.mockResolvedValue(undefined);
  const user = userEvent.setup();
  renderPage(documents);
  await screen.findByText(DOCUMENT.name);

  await openDocumentActions(user);
  await user.click(
    await screen.findByRole("menuitem", { name: DELETE_LABELS.action }),
  );
  expect(await screen.findByRole("alertdialog")).toBeTruthy();
  expect(documents.remove).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: DELETE_LABELS.cancel }));
  expect(documents.remove).not.toHaveBeenCalled();
  await waitFor(() => {
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  await openDocumentActions(user);
  await user.click(
    await screen.findByRole("menuitem", { name: DELETE_LABELS.action }),
  );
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
  documents.list.mockResolvedValue(createDocumentCollectionFixture([DOCUMENT]));
  documents.remove
    .mockRejectedValueOnce(createNetworkError())
    .mockResolvedValue(undefined);
  const user = userEvent.setup();
  renderPage(documents);

  await openDocumentActions(user);
  await user.click(
    await screen.findByRole("menuitem", { name: DELETE_LABELS.action }),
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
    .mockRejectedValueOnce(createNetworkError())
    .mockResolvedValue(createEmptyDocumentCollection());
  renderPage(documents);

  const alerts = await screen.findAllByRole("alert");
  expect(hasNetworkErrorAlert(alerts)).toBe(true);
  fireEvent.click(
    screen.getByRole("button", { name: "secondary:documents.retry" }),
  );
  expect(await screen.findByText(EMPTY_LABEL)).toBeTruthy();
  expect(documents.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
});

it("filters loaded records and starts a download using the returned bytes", async () => {
  const documents = createPort();
  const content = new Blob([PDF_BYTES], { type: DOCUMENT.contentType });
  documents.list.mockResolvedValue(createDocumentCollectionFixture([DOCUMENT]));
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

  const downloadButtons = await screen.findAllByRole("button", {
    name: /agreement.pdf/,
  });
  const downloadButton = downloadButtons[0];
  const hasDownloadButton = downloadButton !== undefined;
  if (!hasDownloadButton) throw new Error("Missing download action button");
  fireEvent.click(downloadButton);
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
  documents.list.mockResolvedValue(createEmptyDocumentCollection());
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
