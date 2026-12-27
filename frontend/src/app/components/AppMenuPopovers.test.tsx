import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import {
  renderMenuPopover,
  type AppMenuPopoverProps,
} from "@/app/components/AppMenuPopovers.js";
import { AppSections } from "@/app/navigation.js";
import { mapSessionToViewModel } from "@/app/presentation/mappers/session-view-model.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";

import type * as nexUi from "@nex-ui/react";
import type { ReactNode } from "react";

/**
 * Required message when the popover has no activating element.
 *
 * @remarks
 * The application treats a missing trigger as a broken overlay transition.
 *
 */
const MISSING_ANCHOR_MESSAGE =
  "An open application popover requires its activating element.";
/**
 * Accessible label identifying the mocked theme preference control.
 *
 * @remarks
 * This marker verifies the profile menu includes the selector.
 *
 */
const THEME_OPTIONS_LABEL = "Theme options";
/**
 * Validated session fixture used by profile and workspace menu scenarios.
 *
 * @remarks
 * The UI must display server-provided identity rather than locale constants.
 *
 */
const TEST_SESSION = mapSessionToViewModel(CURRENT_SESSION_FIXTURE);

/**
 * Props required by the local popover test double.
 *
 * @remarks
 * Only visibility and children affect the menu behavior under test.
 *
 */
interface MockPopoverProps {
  /**
   * Popover content shown while open.
   *
   * @remarks
   * The mock retains application-owned menu content.
   *
   */
  readonly children: ReactNode;
  /**
   * Current visibility state of the selected popover.
   *
   * @remarks
   * Closed menus do not expose interactive content.
   *
   */
  readonly open: boolean;
}

/**
 * Displays popover content as a dialog when the menu is open.
 *
 * @param properties - Controlled visibility and child content.
 *
 * @param properties.children - Popover children under test.
 *
 * @param properties.open - Current popover visibility.
 *
 * @returns Dialog content when open, otherwise null.
 *
 * @remarks
 * Trigger positioning and animation are delegated to the UI library.
 *
 */
function mockPopover({ children, open }: MockPopoverProps) {
  return open ? <div role="dialog">{children}</div> : null;
}

/**
 * Replaces the third-party theme control with an accessible marker.
 *
 * @returns A group identifying the menu's theme control.
 *
 * @remarks
 * Theme persistence is owned by the shared UI provider.
 *
 */
function mockThemeSwitcher() {
  return <div role="group" aria-label={THEME_OPTIONS_LABEL} />;
}

vi.mock("@nex-ui/react", async (importOriginal) => {
  const actual = await importOriginal<typeof nexUi>();

  return {
    ...actual,
    ["Popover"]: mockPopover,
    ["ThemeSwitcher"]: mockThemeSwitcher,
  };
});

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    ...mockTranslationHook(),
    language: "en",
    changeLanguage: vi.fn().mockResolvedValue(true),
  }),
}));

/**
 * Resolves translation keys to stable test-visible text.
 *
 * @param key - Translation key requested by the menu.
 *
 * @returns The key used as the translated value.
 *
 * @remarks
 * Stable keys keep menu assertions independent of locale resources.
 *
 */
function translate(key: string): string {
  return key;
}

/**
 * Provides deterministic translations for the popover components.
 *
 * @returns The mocked translation hook result.
 *
 * @remarks
 * The test surface needs only the key resolver for translated copy.
 *
 */
function mockTranslationHook() {
  return { t: translate };
}

/**
 * Creates open menu props with a valid trigger and overridable callbacks.
 *
 * @param overrides - Optional callback or anchor overrides.
 *
 * @returns Complete popover props for a selected menu.
 *
 * @remarks
 * A fresh trigger preserves the public invariant for every menu instance.
 *
 */
function createProps(
  overrides: Partial<AppMenuPopoverProps> = {},
): AppMenuPopoverProps {
  return {
    anchorElement: document.createElement("button"),
    isOpen: true,
    isSessionError: false,
    isSessionFetching: false,
    onRetrySession: vi.fn(),
    onExitComplete: vi.fn(),
    onClose: vi.fn(),
    onNavigate: vi.fn(),
    onSwitchWorkspace: vi.fn(),
    session: TEST_SESSION,
    ...overrides,
  };
}

afterEach(cleanup);

it("requires a trigger anchor for an open popover", () => {
  expect(() =>
    renderMenuPopover("profile", createProps({ anchorElement: null })),
  ).toThrow(MISSING_ANCHOR_MESSAGE);
});

it("closes notifications before navigating to the envelope list", () => {
  const onClose = vi.fn();
  const onNavigate = vi.fn();

  render(
    renderMenuPopover("notifications", createProps({ onClose, onNavigate })),
  );
  fireEvent.click(
    screen.getByRole("button", { name: /notifications:viewEnvelopes/ }),
  );

  expect(onClose.mock.calls).toHaveLength(1);
  expect(onNavigate.mock.calls).toEqual([[AppSections.Envelopes]]);
  const closeCallOrder =
    onClose.mock.invocationCallOrder.at(0) ?? Number.MAX_SAFE_INTEGER;
  const navigationCallOrder =
    onNavigate.mock.invocationCallOrder.at(0) ?? Number.MAX_SAFE_INTEGER;
  expect(closeCallOrder).toBeLessThan(navigationCallOrder);
});

it("renders notifications as unavailable without simulated rows or read actions", () => {
  render(renderMenuPopover("notifications", createProps()));

  expect(screen.getByText("notifications:emptyTitle")).toBeVisible();
  expect(screen.queryByText("notifications:receivedTitle")).toBeNull();
  expect(
    screen.queryByRole("button", { name: "notifications:markRead" }),
  ).toBeNull();
});

it("renders the active workspace from the current session response", () => {
  render(renderMenuPopover("workspace", createProps()));

  expect(screen.getByText("Example Studio")).toBeVisible();
  expect(screen.getByText("North Consulting")).toBeVisible();
  expect(screen.getAllByRole("button")).toHaveLength(
    TEST_SESSION.workspaces.length,
  );
});

it("switches workspace scope and closes the workspace popover", () => {
  const onSwitchWorkspace = vi.fn();
  const onClose = vi.fn();
  render(
    renderMenuPopover("workspace", createProps({ onClose, onSwitchWorkspace })),
  );

  fireEvent.click(screen.getByRole("button", { name: /North Consulting/ }));

  expect(onSwitchWorkspace).toHaveBeenCalledWith("north-consulting");
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("renders profile identity and a settings link without preference controls", () => {
  const onClose = vi.fn();
  const onNavigate = vi.fn();
  render(renderMenuPopover("profile", createProps({ onClose, onNavigate })));

  expect(
    screen.queryByRole("button", { name: /common:profile\./ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("group", { name: THEME_OPTIONS_LABEL }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "common:language.portugueseBrazil" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Taylor Reed")).toBeVisible();
  expect(screen.getByText("taylor.reed@example.test")).toBeVisible();

  fireEvent.click(
    screen.getByRole("button", { name: "navigation:sections.settings" }),
  );
  expect(onClose).toHaveBeenCalledOnce();
  expect(onNavigate.mock.calls).toEqual([[AppSections.Settings]]);
  const closeCallOrder =
    onClose.mock.invocationCallOrder.at(0) ?? Number.MAX_SAFE_INTEGER;
  const navigationCallOrder =
    onNavigate.mock.invocationCallOrder.at(0) ?? Number.MAX_SAFE_INTEGER;
  expect(closeCallOrder).toBeLessThan(navigationCallOrder);
});

it("offers retry when the current-session request fails", () => {
  const onRetrySession = vi.fn();
  render(
    renderMenuPopover(
      "profile",
      createProps({ isSessionError: true, onRetrySession }),
    ),
  );

  fireEvent.click(screen.getByRole("button", { name: "common:profile.retry" }));
  expect(onRetrySession).toHaveBeenCalledOnce();
});
