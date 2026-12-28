import { Button } from "@nex-ui/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import { AppSidebar, AppTopbar } from "@/app/components/AppChrome.js";
import { AppSections, type Section } from "@/app/navigation.js";
import { mapSessionToViewModel } from "@/app/presentation/mappers/session-view-model.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";

import type * as nexUi from "@nex-ui/react";

/**
 * Resolved theme used to verify the sidebar brand asset.
 *
 * @remarks
 * The mocked theme hook returns this value to the component.
 *
 */
const RESOLVED_THEME = "light";
/**
 * Accessible label rendered by the mocked sidebar navigation.
 *
 * @remarks
 * The test locates the action through its public role and name.
 *
 */
const SIDEBAR_ACTION_LABEL = "Navigate from sidebar";
/**
 * Accessible label rendered by the mocked top-bar actions.
 *
 * @remarks
 * The control invokes the shell's overlay callback.
 *
 */
const TOPBAR_ACTION_LABEL = "Open notifications";
/**
 * Accessible label for the shared primary navigation landmark.
 *
 * @remarks
 * The responsive sidebar retains this navigation name in dialog mode.
 *
 */
const PRIMARY_NAVIGATION_LABEL = "navigation:primaryNav";
/**
 * Overlay opened by the mocked top-bar action.
 *
 * @remarks
 * The top bar forwards this selection with its activating element.
 *
 */
const NOTIFICATIONS_OVERLAY = "notifications";
/**
 * Overlay opened by the mocked workspace switcher.
 *
 * @remarks
 * The sidebar forwards its activating button as the positioning anchor.
 *
 */
const WORKSPACE_OVERLAY = "workspace";
/**
 * Overlay opened by the mocked profile switcher.
 *
 * @remarks
 * Its expanded state follows the selected application overlay.
 *
 */
const PROFILE_OVERLAY = "profile";
/**
 * ARIA state attribute that exposes whether a chrome popover is open.
 *
 * @remarks
 * Workspace, profile, and mobile-menu triggers share this state contract.
 *
 */
const EXPANDED_STATE_ATTRIBUTE = "aria-expanded";
/**
 * Workspace identifier shared by chrome rendering tests.
 *
 * @remarks
 * The sidebar and profile popover must display the same workspace value.
 *
 */
const TEST_WORKSPACE_ID = "workspace-a";
/**
 * Current session fixture used to verify workspace and profile presentation.
 *
 * @remarks
 * Chrome labels must come from the validated session, not workspace IDs.
 *
 */
const TEST_SESSION = mapSessionToViewModel(CURRENT_SESSION_FIXTURE);
/**
 * Number of sidebar close requests sent by the backdrop and collapse control.
 *
 * @remarks
 * Both controls remain independently keyboard accessible.
 *
 */
const EXPECTED_SIDEBAR_CLOSE_REQUESTS = 2;
/**
 * Valid persisted envelope selected by the mocked global-search result.
 *
 * @remarks
 * The top bar forwards this record without changing its API representation.
 *
 */
const SEARCH_RESULT: EnvelopeListItem = {
  createdAt: "2025-01-08T10:00:00.000Z",
  id: "NX-2025-084",
  recipientEmail: "mariana.costa@example.test",
  status: "awaiting_signature",
  title: "Services agreement",
  updatedAt: "2025-01-08T10:48:00.000Z",
};

/**
 * Props accepted by the isolated sidebar-navigation fixture.
 *
 * @remarks
 * Only the application navigation callback is relevant to this shell test.
 *
 */
interface SidebarNavigationMockProps {
  /**
   * Callback that selects an application section.
   *
   * @remarks
   * The sidebar passes the selected destination through this port.
   *
   */
  readonly onNavigate: (section: string) => void;
}

/**
 * Props accepted by the isolated top-bar action fixture.
 *
 * @remarks
 * The shell test verifies the overlay callback and its active button anchor.
 *
 */
interface TopbarActionsMockProps {
  /**
   * Callback that opens an anchored notification menu.
   *
   * @remarks
   * The current button is forwarded as the overlay anchor.
   *
   */
  readonly onToggleOverlay: (
    overlay: typeof NOTIFICATIONS_OVERLAY,
    anchor: HTMLElement,
  ) => void;
  /**
   * Selects an application section from global search.
   *
   * @remarks
   * The top bar forwards the destination to the shell.
   *
   */
  readonly onNavigate: (section: Section) => void;
  /**
   * Opens a persisted envelope selected from search results.
   *
   * @remarks
   * The shell receives the validated API list item.
   *
   */
  readonly onOpenEnvelope: (envelope: EnvelopeListItem) => void;
}

/**
 * Provides one section-navigation action for the sidebar shell.
 *
 * @param properties - Navigation callback passed by the application shell.
 *
 * @param properties.onNavigate - Selects the documents section.
 *
 * @returns A focused navigation control.
 *
 * @remarks
 * This component substitutes only the independent navigation feature.
 *
 */
function mockSidebarNavigation({ onNavigate }: SidebarNavigationMockProps) {
  return (
    <Button
      onClick={() => {
        onNavigate(AppSections.Documents);
      }}
    >
      {SIDEBAR_ACTION_LABEL}
    </Button>
  );
}

/**
 * Provides a trigger action for the top-bar menu wrapper.
 *
 * @param properties - Overlay callback passed by the application shell.
 *
 * @param properties.onToggleOverlay - Opens the notification popover.
 *
 * @param properties.onNavigate - Selects a section from a search result.
 *
 * @param properties.onOpenEnvelope - Opens a selected persisted envelope.
 *
 * @returns A focused overlay control.
 *
 * @remarks
 * The button reports its own element as the requested overlay anchor.
 *
 */
function mockTopbarActions({
  onNavigate,
  onOpenEnvelope,
  onToggleOverlay,
}: TopbarActionsMockProps) {
  return (
    <>
      <Button
        onClick={(event) => {
          onToggleOverlay(NOTIFICATIONS_OVERLAY, event.currentTarget);
        }}
      >
        {TOPBAR_ACTION_LABEL}
      </Button>
      <Button
        onClick={() => {
          onNavigate(AppSections.Contacts);
        }}
      >
        Navigate from global search
      </Button>
      <Button
        onClick={() => {
          onOpenEnvelope(SEARCH_RESULT);
        }}
      >
        Open global search result
      </Button>
    </>
  );
}

vi.mock("@nex-ui/react", async (importOriginal) => {
  const actual = await importOriginal<typeof nexUi>();

  return {
    ...actual,
    useTheme: () => ({ resolvedTheme: RESOLVED_THEME }),
  };
});

vi.mock("@/app/components/AppSidebarNavigation.js", () => ({
  ["AppSidebarNavigation"]: mockSidebarNavigation,
}));

vi.mock("@/app/components/TopbarActions.js", () => ({
  ["TopbarActions"]: mockTopbarActions,
  popoverElementIds: {
    notifications: "notifications-popover",
    profile: "profile-popover",
    workspace: "workspace-popover",
  },
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: mockTranslationHook,
}));

/**
 * Returns translation keys directly for accessible-name assertions.
 *
 * @param key - Stable key requested by the chrome component.
 *
 * @returns The key used as test-visible translated text.
 *
 * @remarks
 * Keeping keys as output makes the test independent of translation resources.
 *
 */
function translate(key: string): string {
  return key;
}

/**
 * Provides the deterministic translation function to chrome components.
 *
 * @returns The translation hook result used in these tests.
 *
 * @remarks
 * The shell only needs the deterministic key resolver in this unit test.
 *
 */
function mockTranslationHook() {
  return { t: translate };
}

afterEach(cleanup);

it("renders an open sidebar drawer as a modal and closes from its backdrop", () => {
  const onCloseSidebar = vi.fn();

  render(
    <AppSidebar
      isSidebarOpen
      onCloseSidebar={onCloseSidebar}
      onNavigate={vi.fn()}
      onToggleOverlay={vi.fn()}
      overlay={null}
      pendingCount={0}
      section={AppSections.Overview}
      session={undefined}
      isSessionError={false}
    />,
  );

  expect(
    screen.getByRole("dialog", { name: PRIMARY_NAVIGATION_LABEL }),
  ).toHaveAttribute("aria-modal", "true");
  expect(screen.getByAltText("NexSignVault")).toHaveAttribute(
    "src",
    `/branding/nexsignvault-logo-${RESOLVED_THEME}.svg`,
  );
  expect(
    screen.getByRole("button", { name: "common:workspace.loading" }),
  ).toHaveAttribute("aria-busy", "true");
  expect(
    screen.getByRole("button", { name: "common:profile.loading" }),
  ).toHaveAttribute("aria-busy", "true");
  fireEvent.click(screen.getByRole("button", { name: "common:app.closeMenu" }));
  expect(onCloseSidebar).toHaveBeenCalledOnce();
  fireEvent.click(
    screen.getByRole("button", { name: "common:app.collapseMenu" }),
  );
  expect(onCloseSidebar).toHaveBeenCalledTimes(EXPECTED_SIDEBAR_CLOSE_REQUESTS);
});

it("forwards sidebar navigation callbacks", () => {
  const onNavigate = vi.fn();

  render(
    <AppSidebar
      isSidebarOpen={false}
      onCloseSidebar={vi.fn()}
      onNavigate={onNavigate}
      onToggleOverlay={vi.fn()}
      overlay={null}
      pendingCount={0}
      section={AppSections.Overview}
      session={undefined}
      isSessionError={false}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: SIDEBAR_ACTION_LABEL }));
  expect(onNavigate).toHaveBeenCalledWith(AppSections.Documents);
});

it("anchors workspace and profile popovers and reflects their expanded state", () => {
  const onToggleOverlay = vi.fn();
  const sidebarProps = {
    isSidebarOpen: false,
    onCloseSidebar: vi.fn(),
    onNavigate: vi.fn(),
    onToggleOverlay,
    pendingCount: 0,
    section: AppSections.Overview,
    session: TEST_SESSION,
    isSessionError: false,
  };
  const { rerender } = render(
    <AppSidebar {...sidebarProps} overlay={WORKSPACE_OVERLAY} />,
  );

  const workspaceTrigger = screen.getByRole("button", {
    name: /Example Studio/,
  });
  expect(workspaceTrigger).toHaveAttribute(EXPANDED_STATE_ATTRIBUTE, "true");
  fireEvent.click(workspaceTrigger);
  expect(onToggleOverlay).toHaveBeenCalledWith(
    WORKSPACE_OVERLAY,
    expect.any(HTMLButtonElement),
  );

  rerender(<AppSidebar {...sidebarProps} overlay={PROFILE_OVERLAY} />);
  const profileTrigger = screen.getByRole("button", {
    name: /Taylor Reed/,
  });
  expect(profileTrigger).toHaveAttribute(EXPANDED_STATE_ATTRIBUTE, "true");
  fireEvent.click(profileTrigger);
  expect(onToggleOverlay).toHaveBeenLastCalledWith(
    PROFILE_OVERLAY,
    expect.any(HTMLButtonElement),
  );
});

it("exposes top-bar menu state and forwards anchored overlay actions", () => {
  const onOpenMenu = vi.fn();
  const onToggleOverlay = vi.fn();
  const onNavigate = vi.fn();
  const onOpenEnvelope = vi.fn();

  render(
    <AppTopbar
      isSidebarOpen
      onNavigate={onNavigate}
      onOpenEnvelope={onOpenEnvelope}
      onOpenMenu={onOpenMenu}
      onToggleOverlay={onToggleOverlay}
      overlay={NOTIFICATIONS_OVERLAY}
      searchGlobal={vi.fn()}
      section={AppSections.Documents}
      workspaceId={TEST_WORKSPACE_ID}
      session={TEST_SESSION}
    />,
  );

  const openMenu = screen.getByRole("button", { name: "common:app.openMenu" });
  expect(openMenu).toHaveAttribute(EXPANDED_STATE_ATTRIBUTE, "true");
  const currentBreadcrumb = screen.getByText("navigation:sections.documents");
  expect(currentBreadcrumb).toBeVisible();
  expect(currentBreadcrumb).toHaveClass("current-breadcrumb");
  expect(
    screen.getByText("Example Studio").closest(".workspace-breadcrumb"),
  ).not.toBeNull();
  fireEvent.click(openMenu);
  expect(onOpenMenu).toHaveBeenCalledOnce();

  fireEvent.click(screen.getByRole("button", { name: TOPBAR_ACTION_LABEL }));
  expect(onToggleOverlay).toHaveBeenCalledWith(
    NOTIFICATIONS_OVERLAY,
    expect.any(HTMLButtonElement),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Navigate from global search" }),
  );
  expect(onNavigate).toHaveBeenCalledWith(AppSections.Contacts);
  fireEvent.click(
    screen.getByRole("button", { name: "Open global search result" }),
  );
  expect(onOpenEnvelope).toHaveBeenCalledWith(SEARCH_RESULT);
});
