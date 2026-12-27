import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import {
  createDocumentCollectionFixture,
  createDocumentTestPort,
  documentFixture,
  renderDocumentTestPage,
  waitForUploadAbort,
} from "@/modules/documents/presentation/document-test-support.js";

afterEach(cleanup);

it("keeps upload feedback on the submit action and prevents another batch", async () => {
  const documents = createDocumentTestPort();
  documents.list.mockResolvedValue(
    createDocumentCollectionFixture([documentFixture]),
  );
  documents.upload.mockImplementation(waitForUploadAbort);
  const user = userEvent.setup();
  renderDocumentTestPage(documents);
  await user.upload(
    screen.getByLabelText("secondary:documents.uploadDropzoneLabel"),
    new File(["%PDF-"], documentFixture.name, {
      type: documentFixture.contentType,
    }),
  );
  const submit = screen.getByRole("button", {
    name: "secondary:documents.uploadSubmit",
  });
  fireEvent.click(submit);
  fireEvent.click(submit);
  await waitFor(() => {
    expect(documents.upload).toHaveBeenCalledOnce();
    expect(submit).toBeDisabled();
    expect(
      screen.getByRole("status", {
        name: "secondary:documents.uploadProgress",
      }),
    ).toBeInTheDocument();
  });
  expect(
    screen.getByRole("button", {
      name: `secondary:documents.actionsAccessible ${documentFixture.name}`,
    }),
  ).toBeEnabled();
});

it("shows copy progress on the affected action without hiding other controls", async () => {
  const documents = createDocumentTestPort();
  documents.list.mockResolvedValue(
    createDocumentCollectionFixture([documentFixture]),
  );
  documents.duplicate.mockImplementation(() => new Promise(vi.fn()));
  const user = userEvent.setup();
  renderDocumentTestPage(documents);
  const trigger = await screen.findByRole("button", {
    name: `secondary:documents.actionsAccessible ${documentFixture.name}`,
  });
  await user.click(trigger);
  await user.click(
    await screen.findByRole("menuitem", {
      name: `secondary:documents.duplicateAccessible ${documentFixture.name}`,
    }),
  );
  expect(
    screen.getByRole("status", { name: "secondary:documents.duplicating" }),
  ).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
  await user.click(trigger);
  expect(
    await screen.findByRole("menuitem", {
      name: `secondary:documents.renameAccessible ${documentFixture.name}`,
    }),
  ).toBeEnabled();
});

it("shows download progress on the selected document action", async () => {
  const documents = createDocumentTestPort();
  documents.list.mockResolvedValue(
    createDocumentCollectionFixture([documentFixture]),
  );
  documents.download.mockImplementation(() => new Promise(vi.fn()));
  const user = userEvent.setup();
  renderDocumentTestPage(documents);
  const download = await screen.findByRole("button", {
    name: /secondary:documents\.download/,
  });
  await user.click(download);
  expect(download).toBeDisabled();
  expect(
    screen.getByRole("status", { name: "secondary:documents.downloading" }),
  ).toBeInTheDocument();
});
