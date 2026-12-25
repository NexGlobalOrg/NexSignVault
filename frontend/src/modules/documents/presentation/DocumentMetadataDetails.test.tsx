import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { DocumentMetadataDetails } from "@/modules/documents/presentation/DocumentMetadataDetails.js";

/**
 * Language selected by the isolated translation hook.
 *
 * @remarks
 * Tests change it before rerendering to exercise locale-aware formatting.
 *
 */
const locale = vi.hoisted(() => ({ language: "en" }));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: locale.language,
    t: (key: string, values?: Record<string, string>) =>
      values?.["size"] ?? key,
  }),
}));

afterEach(() => {
  cleanup();
  locale.language = "en";
});

it("formats exact bytes and creation time in the selected language", () => {
  const item: DocumentMetadata = {
    id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
    name: "source.pdf",
    contentType: "application/pdf",
    size: 10_240,
    createdAt: "2025-01-08T10:00:00.000Z",
  };
  const view = render(<DocumentMetadataDetails item={item} />);
  expect(screen.getByText("10,240")).toBeTruthy();
  expect(screen.getByText(item.contentType)).toBeTruthy();
  const time = document.querySelector("time");
  expect(time).toHaveAttribute("datetime", item.createdAt);
  expect(time).toHaveTextContent(
    new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(item.createdAt)),
  );
  locale.language = "pt-BR";
  view.rerender(<DocumentMetadataDetails item={item} />);
  expect(screen.getByText("10.240")).toBeTruthy();
  expect(time).toHaveTextContent(
    new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(item.createdAt)),
  );
});
