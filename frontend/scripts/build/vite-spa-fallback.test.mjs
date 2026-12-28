import { describe, expect, it } from "vitest";

import { isPageRequest } from "#scripts/build/vite-spa-fallback.ts";

/**
 * Route used to verify method and content negotiation.
 *
 * @remarks It is a client-side destination, not an API or static asset.
 *
 */
const DOCUMENTS_PATH = "/documents";

describe("page history fallback", () => {
  it.each([
    ["/documents?view=grid", "GET", "text/html", true],
    ["/envelopes/nested", "HEAD", "*/*", true],
    ["/api/v1/session", "GET", "*/*", false],
    ["/api", "GET", "text/html", false],
    ["/branding/missing.svg", "GET", "text/html", false],
    ["/assets/missing%2Ejs", "GET", "*/*", false],
    ["/@vite/client", "GET", "*/*", false],
    [DOCUMENTS_PATH, "POST", "text/html", false],
    [DOCUMENTS_PATH, "GET", "application/json", false],
    ["/%invalid", "GET", "text/html", false],
  ])(
    "classifies %s without rewriting API or assets",
    (url, method, accept, expected) => {
      const request = { url, method, headers: { accept } };
      expect(isPageRequest(request)).toBe(expected);
    },
  );
});
