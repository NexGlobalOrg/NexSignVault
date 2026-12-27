import { cleanup, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import {
  createEmptyDocumentCollection,
  createDocumentTestPort,
  renderDocumentTestPage,
} from "@/modules/documents/presentation/document-test-support.js";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it("requests the validated document view restored from the browser URL", async () => {
  const page = 3;
  const pageSize = 50;
  window.history.replaceState(
    null,
    "",
    `/documents?page=${page}&pageSize=${pageSize}&sizeRange=small&sort=name#top`,
  );
  const documents = createDocumentTestPort();
  documents.list.mockReturnValue(new Promise(vi.fn()));
  renderDocumentTestPage(documents);
  await waitFor(() => {
    expect(documents.list).toHaveBeenCalledWith(
      expect.objectContaining({
        page,
        pageSize,
        sizeRange: "small",
        sortBy: "name",
        sortOrder: "asc",
      }),
      expect.any(AbortSignal),
    );
  });
  expect(window.location.hash).toBe("#top");
});

it("replaces an out-of-range document page with the server-selected page", async () => {
  window.history.replaceState(null, "", "/documents?page=3&sort=name#top");
  const documents = createDocumentTestPort();
  documents.list.mockResolvedValue(createEmptyDocumentCollection());
  renderDocumentTestPage(documents);
  await waitFor(() => {
    expect(window.location.search).toBe("?sort=name");
  });
  expect(window.location.hash).toBe("#top");
});
