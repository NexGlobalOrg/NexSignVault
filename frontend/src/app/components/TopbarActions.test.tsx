import { Button } from "@nex-ui/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { TopbarActions } from "@/app/components/TopbarActions.js";
import { AppSections } from "@/app/navigation.js";
import type * as globalSearchPresentation from "@/modules/global-search/presentation/index.js";

/**
 * Accessible label shown by the mock global-search action.
 *
 * @remarks
 * The test selects a local page through this single result.
 *
 */
const SEARCH_RESULT_LABEL = "Select first page result";
/**
 * Ordered local-page catalog expected by the app-owned search adapter.
 *
 * @remarks
 * All real application destinations should remain searchable.
 *
 */
const EXPECTED_PAGE_IDS =
  "overview,envelopes,documents,templates,contacts,settings";
/**
 * Workspace used to verify query-scope forwarding.
 *
 * @remarks
 * The top-bar must preserve its current workspace when rendering search.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Profile overlay state used to disable the global-search shortcut.
 *
 * @remarks
 * Keyboard search is unavailable while an application popover is active.
 *
 */
const PROFILE_OVERLAY = "profile";
/**
 * Notifications overlay identifier passed to the app callback.
 *
 * @remarks
 * The current trigger must be forwarded as the callback's anchor.
 *
 */
const NOTIFICATIONS_OVERLAY = "notifications";
/**
 * Data attribute carrying the local page identifiers to the DOM.
 *
 * @remarks
 * It provides a stable observable for the top-bar page catalog.
 *
 */
const PAGE_IDS_ATTRIBUTE = "data-page-ids";
/**
 * Data attribute carrying current shortcut availability.
 *
 * @remarks
 * The search feature must disable keyboard access behind overlays.
 *
 */
const SHORTCUT_STATE_ATTRIBUTE = "data-shortcuts-enabled";

/**
 * Search-page values needed by the mocked search component.
 *
 * @remarks
 * These fields cover the identifier and destination consumed by the shell.
 *
 */
interface MockSearchablePage {
  /**
   * Stable identifier for an application page.
   *
   * @remarks
   * The ids preserve the searchable catalog order.
   *
   */
  readonly id: string;
  /**
   * Section opened by selecting the page result.
   *
   * @remarks
   * The value is forwarded to the app navigation callback.
   *
   */
  readonly value: string;
}

/**
 * Props passed between top-bar actions and the global-search feature.
 *
 * @remarks
 * The mock inspects only the app-owned integration contract.
 *
 */
interface MockGlobalSearchProps {
  /**
   * Whether the shell permits the search keyboard shortcut.
   *
   * @remarks
   * An active overlay disables keyboard search.
   *
   */
  readonly keyboardShortcutsEnabled: boolean;
  /**
   * Callback for selected local page results.
   *
   * @remarks
   * Only explicit result selection triggers application navigation.
   *
   */
  readonly onNavigatePage: (section: string) => void;
  /**
   * Local page catalog exposed by the top-bar adapter.
   *
   * @remarks
   * The test inspects ids and selects the first page value.
   *
   */
  readonly pages: readonly MockSearchablePage[];
  /**
   * Workspace scope supplied to global search.
   *
   * @remarks
   * Search results are isolated by this cache scope.
   *
   */
  readonly workspaceId: string;
}

/**
 * Displays the first page result and exposes search adapter inputs.
 *
 * @param properties - Search state passed by the top-bar actions.
 *
 * @param properties.keyboardShortcutsEnabled - Shell shortcut availability.
 *
 * @param properties.onNavigatePage - Page-selection callback.
 *
 * @param properties.pages - Local pages available through search.
 *
 * @param properties.workspaceId - Current search workspace scope.
 *
 * @returns A focused search adapter test surface.
 *
 * @remarks
 * The actual query surface is covered by the feature's own unit tests.
 *
 */
function mockGlobalSearch({
  keyboardShortcutsEnabled,
  onNavigatePage,
  pages,
  workspaceId,
}: MockGlobalSearchProps) {
  const firstPageValue = pages[0]?.value;
  const hasFirstPage = firstPageValue !== undefined;

  return (
    <div
      data-page-ids={pages.map(({ id }) => id).join(",")}
      data-shortcuts-enabled={String(keyboardShortcutsEnabled)}
      data-workspace={workspaceId}
    >
      <Button
        onClick={() => {
          if (hasFirstPage) {
            onNavigatePage(firstPageValue);
          }
        }}
      >
        {SEARCH_RESULT_LABEL}
      </Button>
    </div>
  );
}

/**
 * Resolves translation keys as visible values for the test assertions.
 *
 * @param key - Stable key requested from the translation hook.
 *
 * @returns The key used as rendered text.
 *
 * @remarks
 * Stable keys keep accessible-name assertions independent from resources.
 *
 */
function translate(key: string): string {
  return key;
}

/**
 * Provides deterministic translated strings to chrome actions.
 *
 * @returns The mock translation hook result.
 *
 * @remarks
 * Chrome interactions need only the deterministic key resolver here.
 *
 */
function mockTranslationHook() {
  return { t: translate };
}

vi.mock(
  "@/modules/global-search/presentation/index.js",
  async (importOriginal) => {
    const actual = await importOriginal<typeof globalSearchPresentation>();

    return { ...actual, ["GlobalSearch"]: mockGlobalSearch };
  },
);

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: mockTranslationHook,
}));

afterEach(cleanup);

it("supplies the local searchable catalog and disables shortcuts behind overlays", () => {
  const onNavigate = vi.fn();
  const onToggleOverlay = vi.fn();
  const { rerender } = render(
    <TopbarActions
      onNavigate={onNavigate}
      onOpenEnvelope={vi.fn()}
      onToggleOverlay={onToggleOverlay}
      overlay={null}
      session={undefined}
      searchGlobal={vi.fn()}
      workspaceId={WORKSPACE_ID}
    />,
  );

  const searchSurface = document.querySelector("[data-page-ids]");
  expect(searchSurface).toHaveAttribute(PAGE_IDS_ATTRIBUTE, EXPECTED_PAGE_IDS);
  expect(searchSurface).toHaveAttribute(SHORTCUT_STATE_ATTRIBUTE, "true");
  expect(searchSurface).toHaveAttribute("data-workspace", WORKSPACE_ID);
  fireEvent.click(screen.getByRole("button", { name: SEARCH_RESULT_LABEL }));
  expect(onNavigate).toHaveBeenCalledWith(AppSections.Overview);

  rerender(
    <TopbarActions
      onNavigate={onNavigate}
      onOpenEnvelope={vi.fn()}
      onToggleOverlay={onToggleOverlay}
      overlay={PROFILE_OVERLAY}
      session={undefined}
      searchGlobal={vi.fn()}
      workspaceId={WORKSPACE_ID}
    />,
  );
  expect(
    document.querySelector(`[${SHORTCUT_STATE_ATTRIBUTE}="false"]`),
  ).toHaveAttribute(SHORTCUT_STATE_ATTRIBUTE, "false");
});

it("exposes active overlay state and forwards the clicked trigger", () => {
  const onToggleOverlay = vi.fn();

  render(
    <TopbarActions
      onNavigate={vi.fn()}
      onOpenEnvelope={vi.fn()}
      onToggleOverlay={onToggleOverlay}
      overlay={NOTIFICATIONS_OVERLAY}
      session={undefined}
      searchGlobal={vi.fn()}
      workspaceId={WORKSPACE_ID}
    />,
  );

  const notifications = screen.getByRole("button", {
    name: "notifications:open",
  });
  expect(notifications).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(notifications);
  expect(onToggleOverlay).toHaveBeenCalledWith(
    NOTIFICATIONS_OVERLAY,
    expect.any(HTMLButtonElement),
  );
});
