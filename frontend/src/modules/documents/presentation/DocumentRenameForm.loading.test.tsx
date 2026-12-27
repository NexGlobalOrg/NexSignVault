import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import {
  createDocumentCollectionFixture,
  createDocumentTestPort,
  documentFixture,
  renderDocumentTestPage,
} from "@/modules/documents/presentation/document-test-support.js";

afterEach(cleanup);

it("announces rename progress and prevents repeated submissions", async () => {
  const documents = createDocumentTestPort();
  documents.list.mockResolvedValue(
    createDocumentCollectionFixture([documentFixture]),
  );
  documents.rename.mockImplementation(() => new Promise(vi.fn()));
  const user = userEvent.setup();
  renderDocumentTestPage(documents);
  await user.click(
    await screen.findByRole("button", {
      name: `secondary:documents.actionsAccessible ${documentFixture.name}`,
    }),
  );
  await user.click(
    await screen.findByRole("menuitem", {
      name: `secondary:documents.renameAccessible ${documentFixture.name}`,
    }),
  );
  const form = screen
    .getByLabelText(/secondary:documents\.renameName/)
    .closest("form");
  if (form === null) throw new Error("Missing rename form");
  fireEvent.submit(form);
  fireEvent.submit(form);
  await waitFor(() => {
    expect(documents.rename).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: "secondary:documents.saveName" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("status", { name: "secondary:documents.savingName" }),
    ).toBeInTheDocument();
  });
});
