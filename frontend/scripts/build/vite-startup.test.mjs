import { readFileSync } from "node:fs";

import { JSDOM } from "jsdom";
import { expect, it } from "vitest";

import { prebootstrapConfiguration } from "#scripts/build/vite-startup.ts";
import en from "#startup/locales/en/common.json" with { type: "json" };
import ptBr from "#startup/locales/pt-BR/common.json" with { type: "json" };

/**
 * Source entry document used by the Vite startup plugin.
 *
 * @remarks Vitest runs from the frontend workspace root.
 *
 */
const html = readFileSync("index.html", "utf8");

/**
 * Error container in the static startup surface.
 *
 * @remarks Both module errors and timeouts reveal this element.
 *
 */
const ERROR_ID = "prebootstrap-error";

/**
 * Localized startup message in the static surface.
 *
 * @remarks Tests compare this text with the canonical locale resource.
 *
 */
const MESSAGE_ID = "prebootstrap-message";

/**
 * Evaluates the startup surface with controlled browser preferences.
 *
 * @remarks Module loading is intentionally left to each isolated test.
 *
 * @param storage - Initial browser preferences.
 *
 * @param systemDark - Whether the system prefers dark colors.
 *
 * @param defaultLocale - Optional configured application locale.
 *
 * @returns The isolated document and captured timeout callback.
 *
 */
function renderPrebootstrap(storage, systemDark = false, defaultLocale) {
  const plugin = prebootstrapConfiguration(defaultLocale);
  const transformed = plugin.transformIndexHtml(html);
  let timeout;
  const dom = new JSDOM(transformed, {
    url: "https://example.test/documents?sort=name#top",
    runScripts: "dangerously",
    beforeParse(window) {
      window.matchMedia = () => ({ matches: systemDark });
      window.setTimeout = (callback) => {
        timeout = callback;
        return 1;
      };
      for (const [key, value] of Object.entries(storage)) {
        window.localStorage.setItem(key, value);
      }
    },
  });
  return { dom, timeout };
}

it("uses the stored locale, theme and canonical startup messages", () => {
  const { dom } = renderPrebootstrap({
    "nex-ui:theme-preference": "dark",
    "nexsignvault.locale": "en",
  });
  const { document } = dom.window;
  expect(document.documentElement.lang).toBe("en");
  expect(document.documentElement.dataset.nexTheme).toBe("dark");
  expect(document.getElementById(MESSAGE_ID).textContent).toBe(en.app.starting);
  expect(
    document.getElementById("prebootstrap-progress").getAttribute("aria-label"),
  ).toBe(en.app.starting);
  expect(document.getElementById("prebootstrap-logo").getAttribute("src")).toBe(
    "/branding/nexsignvault-icon-dark.svg",
  );
  dom.window.close();
});

it("recovers from a failed module without changing the requested URL", () => {
  const { dom } = renderPrebootstrap({});
  const { document } = dom.window;
  document
    .querySelector('script[type="module"]')
    .dispatchEvent(new dom.window.Event("error"));
  expect(document.getElementById("prebootstrap-loading").hidden).toBe(true);
  expect(document.getElementById(ERROR_ID).hidden).toBe(false);
  expect(
    document.getElementById("prebootstrap-error-message").textContent,
  ).toBe(ptBr.app.startupError);
  expect(document.getElementById("prebootstrap-retry").textContent).toBe(
    ptBr.actions.retry,
  );
  expect(
    dom.window.location.pathname +
      dom.window.location.search +
      dom.window.location.hash,
  ).toBe("/documents?sort=name#top");
  dom.window.close();
});

it("exposes recovery after a stalled entry and ignores unsupported stored locales", () => {
  const { dom, timeout } = renderPrebootstrap(
    { "nexsignvault.locale": "constructor", "nexdoc.locale": "en" },
    true,
  );
  expect(dom.window.document.documentElement.lang).toBe("en");
  expect(dom.window.document.documentElement.dataset.nexTheme).toBe("dark");
  timeout();
  expect(dom.window.document.getElementById(ERROR_ID).hidden).toBe(false);
  dom.window.close();
});

it("uses the configured locale when no stored preference is available", () => {
  const { dom } = renderPrebootstrap({}, false, "en");
  expect(dom.window.document.documentElement.lang).toBe("en");
  expect(dom.window.document.getElementById(MESSAGE_ID).textContent).toBe(
    en.app.starting,
  );
  dom.window.close();
});
