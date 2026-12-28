import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { DocumentRequestError } from "@/modules/documents/application/document-port.js";
import {
  createDocumentCollectionFixture,
  createDocumentTestPort as createPort,
  documentFixture as SOURCE,
  renderDocumentTestPage as renderLibrary,
} from "@/modules/documents/presentation/document-test-support.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Accessible key for the copy action under the translation mock.
 *
 * @remarks
 * Both success and failure cases exercise the same control.
 *
 */
const COPY_ACTION = `secondary:documents.duplicateAccessible ${SOURCE.name}`;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("refreshes the collection only after the copy commits", async () => {
  const documents = createPort();
  const copy = { ...SOURCE, id: "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7" };
  const expectedDocuments = [SOURCE, copy];
  documents.list
    .mockResolvedValueOnce(createDocumentCollectionFixture([SOURCE]))
    .mockResolvedValue(createDocumentCollectionFixture(expectedDocuments));
  documents.duplicate.mockResolvedValue(copy);
  renderLibrary(documents);
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: `secondary:documents.actionsAccessible ${SOURCE.name}`,
    }),
  );
  await user.click(await screen.findByRole("menuitem", { name: COPY_ACTION }));
  expect(await screen.findAllByText(SOURCE.name)).toHaveLength(
    expectedDocuments.length,
  );
  expect(screen.getAllByText(`5 common:fileSize.byte`)).toHaveLength(
    expectedDocuments.length,
  );
  const creationTimes = document.querySelectorAll("time");
  expect(creationTimes).toHaveLength(expectedDocuments.length);
  expect(creationTimes[0]).toHaveAttribute("datetime", SOURCE.createdAt);
  const actionTriggers = screen.getAllByRole("button", {
    name: `secondary:documents.actionsAccessible ${copy.name}`,
  });
  const copyTrigger = actionTriggers.at(-1);
  const hasCopyTrigger = copyTrigger !== undefined;
  if (!hasCopyTrigger) throw new Error("Missing copy action trigger");
  await user.click(copyTrigger);
  expect(
    await screen.findByRole("menuitem", {
      name: `secondary:documents.duplicateAccessible ${copy.name}`,
    }),
  ).toBeTruthy();
  expect(documents.duplicate).toHaveBeenCalledWith(
    SOURCE.id,
    expect.any(AbortSignal),
  );
  expect(documents.list).toHaveBeenCalledTimes(expectedDocuments.length);
});

it("reports a copy failure without inventing a document", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createDocumentCollectionFixture([SOURCE]));
  documents.duplicate.mockRejectedValue(
    new DocumentRequestError({
      errorCode: frontendErrorCodes.networkError,
      fieldErrors: [],
    }),
  );
  renderLibrary(documents);
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: `secondary:documents.actionsAccessible ${SOURCE.name}`,
    }),
  );
  await user.click(await screen.findByRole("menuitem", { name: COPY_ACTION }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    frontendErrorCodes.networkError,
  );
  expect(screen.getAllByText(SOURCE.name)).toHaveLength(1);
  expect(documents.list).toHaveBeenCalledTimes(1);
});

it("keeps document action labels concise and hides the technical ID from row copy", async () => {
  const documents = createPort();
  documents.list.mockResolvedValue(createDocumentCollectionFixture([SOURCE]));
  const user = userEvent.setup();
  renderLibrary(documents);
  await screen.findByText(SOURCE.name);
  await user.click(
    screen.getByRole("button", {
      name: `secondary:documents.actionsAccessible ${SOURCE.name}`,
    }),
  );

  expect(
    await screen.findByRole("menuitem", { name: COPY_ACTION }),
  ).toHaveTextContent("secondary:documents.duplicate");
  expect(
    screen.getByRole("menuitem", {
      name: `secondary:documents.renameAccessible ${SOURCE.name}`,
    }),
  ).toHaveTextContent("secondary:documents.rename");
  expect(screen.queryByText(SOURCE.id)).not.toBeInTheDocument();
  expect(
    screen.queryByText(`secondary:documents.reference ${SOURCE.id}`),
  ).not.toBeInTheDocument();
});
