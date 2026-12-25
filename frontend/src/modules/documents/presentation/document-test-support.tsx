import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { vi } from "vitest";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import type { DocumentPort } from "@/modules/documents/application/document-port.js";
import { DocumentsPage } from "@/modules/documents/presentation/DocumentsPage.js";

/**
 * Optional identifier interpolated by the test translation stub.
 *
 * @remarks
 * It distinguishes actions for same-name documents.
 *
 */
interface TranslationValues {
  /**
   * Identifier supplied by an individual document action.
   *
   * @remarks
   * Translation keys without this value remain unchanged.
   *
   */
  readonly id?: string;
  /**
   * Formatted byte count for a document size label.
   *
   * @remarks
   * Values without a byte count remain unchanged.
   *
   */
  readonly size?: string;
}

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string, values?: TranslationValues) => {
      const hasIdentifier = values?.id !== undefined;
      const hasSize = values?.size !== undefined;
      if (hasIdentifier) return `${key} ${values.id}`;
      return hasSize ? `${key} ${values.size}` : key;
    },
    translateErrorCode: (code: string) => code,
  }),
}));

/**
 * Valid metadata used by isolated document-library scenarios.
 *
 * @remarks
 * File bytes are supplied separately through the mocked port.
 *
 */
export const documentFixture = {
  id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  name: "agreement.pdf",
  contentType: "application/pdf",
  size: 5,
  createdAt: "2025-01-08T10:00:00.000Z",
} as const;

/**
 * Waits for cancellation of an outstanding document upload.
 *
 * @remarks The port fixture does not access a server.
 *
 * @param args - File and caller-owned abort signal.
 *
 * @returns A promise that rejects when the signal is aborted.
 *
 */
export function waitForUploadAbort(
  ...args: Parameters<DocumentPort["upload"]>
): ReturnType<DocumentPort["upload"]> {
  const signal = args[1];
  return new Promise((...callbacks) => {
    const reject = callbacks[1];
    signal.addEventListener("abort", () => {
      reject(new Error("cancelled"));
    });
  });
}

/**
 * Creates an empty paginated document collection fixture.
 *
 * @remarks
 * It matches the server response shape used by upload and retry tests.
 *
 * @returns One empty validated collection page.
 *
 */
export function createEmptyDocumentCollection() {
  return {
    items: [],
    page: 1,
    pageSize: 25,
    totalItems: 0,
    totalPages: 0,
  };
}

/**
 * Creates a paginated document collection fixture.
 *
 * @remarks
 * It returns a one-page server response for presentation tests.
 *
 * @param items - Metadata visible on the fixture page.
 *
 * @returns A paginated collection with matching totals.
 *
 */
export function createDocumentCollectionFixture(
  items: readonly DocumentMetadata[],
) {
  const hasItems = items.length > 0;
  return {
    items: [...items],
    page: 1,
    pageSize: 25,
    totalItems: items.length,
    totalPages: hasItems ? 1 : 0,
  };
}

/**
 * Constructs isolated port spies without accessing the network.
 *
 * @remarks
 * Individual tests configure results appropriate to their scenario.
 *
 * @returns A document port with independently replaceable methods.
 *
 */
export function createDocumentTestPort() {
  return {
    list: vi.fn<DocumentPort["list"]>(),
    upload: vi.fn<DocumentPort["upload"]>(),
    download: vi.fn<DocumentPort["download"]>(),
    rename: vi.fn<DocumentPort["rename"]>(),
    duplicate: vi.fn<DocumentPort["duplicate"]>(),
    remove: vi.fn<DocumentPort["remove"]>(),
  };
}

/**
 * Renders the page with an isolated query cache and workspace.
 *
 * @remarks
 * Queries do not retry automatically in these interaction tests.
 *
 * @param documents - Isolated document port.
 *
 * @param search - Optional caller-owned filter text.
 *
 * @returns The rendered page, its query client and search callback.
 *
 */
export function renderDocumentTestPage(documents: DocumentPort, search = "") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const onSearch = vi.fn();
  const view = render(
    <QueryClientProvider client={client}>
      <DocumentsPage
        documents={documents}
        onSearch={onSearch}
        search={search}
        workspaceId="workspace-a"
      />
    </QueryClientProvider>,
  );
  return { ...view, client, onSearch };
}
