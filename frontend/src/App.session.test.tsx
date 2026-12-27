import { ThemeProvider } from "@nex-ui/react";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, expect, it, vi } from "vitest";

import app from "@/App.js";
import { nexSignVaultTheme } from "@/theme/nexsignvault-theme.js";

/**
 * Controlled session state shared by the application-hook mock.
 *
 * @remarks It allows session gating to be tested without backend requests.
 *
 */
const sessionState = vi.hoisted(() => ({
  errorCode: undefined as string | undefined,
  hasError: false,
  retry: vi.fn(),
  session: undefined as object | undefined,
}));

vi.mock("@/app/hooks/use-app-state.js", () => ({
  useAppState: () => ({
    envelopes: [],
    isNotFound: false,
    isSessionError: sessionState.hasError,
    language: "en",
    retrySessionQuery: sessionState.retry,
    session: sessionState.session,
    sessionErrorCode: sessionState.errorCode,
  }),
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(() => {
  cleanup();
  sessionState.errorCode = undefined;
  sessionState.hasError = false;
  sessionState.session = undefined;
  sessionState.retry.mockReset();
});

it.each(["UNAUTHENTICATED", "PERMISSION_DENIED", "WORKSPACE_NOT_FOUND"])(
  "hides workspace content after a %s response without owning startup recovery",
  (errorCode) => {
    sessionState.errorCode = errorCode;
    sessionState.hasError = true;
    sessionState.session = {};
    const { container } = render(
      <ThemeProvider defaultMode="system" theme={nexSignVaultTheme}>
        {createElement(app)}
      </ThemeProvider>,
    );
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  },
);

it("keeps workspace content and splash ownership outside App while session is pending", () => {
  const { container } = render(
    <ThemeProvider defaultMode="system" theme={nexSignVaultTheme}>
      {createElement(app)}
    </ThemeProvider>,
  );
  expect(container).toBeEmptyDOMElement();
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(screen.queryByRole("progressbar")).toBeNull();
});

it("hides workspace content when session loading fails so the coordinator owns recovery", () => {
  sessionState.hasError = true;
  const { container } = render(
    <ThemeProvider defaultMode="system" theme={nexSignVaultTheme}>
      {createElement(app)}
    </ThemeProvider>,
  );
  expect(container).toBeEmptyDOMElement();
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});
