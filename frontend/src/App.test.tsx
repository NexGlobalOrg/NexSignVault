import { Button } from "@nex-ui/react";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type {
  EnvelopeCollection,
  EnvelopeListItem,
  ListEnvelopesQuery,
} from "@nexsignvault/validation/envelopes";

import {
  AppSidebar as appSidebar,
  AppTopbar as appTopbar,
} from "@/app/components/AppChrome.js";
import { AppOverlayLayers as appOverlayLayers } from "@/app/components/AppOverlayLayers.js";
import { AppPage as appPage } from "@/app/components/AppPage.js";
import { AppSections } from "@/app/navigation.js";
import { EnvelopeListQueryError } from "@/modules/envelopes/application/index.js";
import { EnvelopeQueryStatus as envelopeQueryStatus } from "@/modules/envelopes/presentation/index.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";
import { renderApplication } from "@/test-utils/render-application.js";

/**
 * Accessible label identifying the mocked profile-overlay trigger.
 *
 * @remarks
 * The trigger supplies the anchor used by the application's popover lifecycle.
 *
 */
const profileTriggerLabel = "Open profile menu";
/**
 * Accessible label identifying the mocked new-envelope action.
 *
 * @remarks
 * The action exercises the page-to-layout overlay callback.
 *
 */
const createEnvelopeLabel = "Create envelope";
/**
 * Accessible label identifying the mocked global-search result.
 *
 * @remarks
 * Selecting it passes a validated list item through the application mapper.
 *
 */
const openEnvelopeLabel = "Open envelope";
/**
 * Accessible label identifying overlay dismissal.
 *
 * @remarks
 * The callback must close the overlay and clear its trigger anchor.
 *
 */
const closeOverlayLabel = "Close overlay";
/**
 * Accessible label identifying the mocked mobile-sidebar dismissal action.
 *
 * @remarks
 * The callback returns focus to the closed application shell.
 *
 */
const closeSidebarLabel = "Close sidebar";
/**
 * Stable identifier for the active profile menu.
 *
 * @remarks
 * It distinguishes the selected popover from modal overlays in assertions.
 *
 */
const profileOverlayName = "profile";
/**
 * Stable identifier for the new-envelope modal.
 *
 * @remarks
 * The page action selects this overlay through application state.
 *
 */
const newEnvelopeOverlayName = "new";
/**
 * Stable identifier for the selected-envelope detail modal.
 *
 * @remarks
 * Search selection opens details for the mapped envelope.
 *
 */
const detailOverlayName = "detail";
/**
 * Section displayed after the application navigation action.
 *
 * @remarks
 * The page callback navigates to this secondary section.
 *
 */
const documentsSectionLabel = "Open documents";
/**
 * Accessible label identifying the mocked mobile-menu trigger.
 *
 * @remarks
 * Activating it requests that the application sidebar opens.
 *
 */
const openMenuLabel = "Open menu";
/**
 * Accessible label identifying the query retry control.
 *
 * @remarks
 * Activating it must refetch the current collection.
 *
 */
const retryQueryLabel = "Retry query";
/**
 * Test identifier for the selected application overlay.
 *
 * @remarks
 * The mocked layer exposes current overlay state through this element.
 *
 */
const selectedOverlayTestId = "selected-overlay";
/**
 * Attribute exposing whether the mobile sidebar is open.
 *
 * @remarks
 * The profile trigger mirrors this state for assistive technology.
 *
 */
const sidebarExpandedAttribute = "aria-expanded";
/**
 * Number of list requests expected after one explicit retry on the overview.
 *
 * @remarks
 * The overview makes separate list and attention requests before the retry.
 *
 */
const listCallsAfterRetry = 3;
/**
 * Independent list and attention requests made by the initial overview.
 *
 * @remarks
 * Both requests use the same port with different query keys.
 *
 */
const initialOverviewListCalls = 2;
/**
 * Valid API collection supplied to the isolated application composition.
 *
 * @remarks
 * Its single item verifies that the app maps API data before passing it to
 * presentation components.
 *
 */
const envelopeListItem: EnvelopeListItem = {
  createdAt: "2025-01-08T10:00:00.000Z",
  id: "NX-2025-084",
  recipientEmail: "mariana.costa@example.test",
  status: "awaiting_signature",
  title: "Services agreement",
  updatedAt: "2025-01-08T10:48:00.000Z",
};
/**
 * Successful API response used by the application query.
 *
 * @remarks
 * Counts and pagination metadata remain consistent with its single item.
 *
 */
const envelopeCollection: EnvelopeCollection = {
  items: [envelopeListItem],
  page: 1,
  pageSize: 25,
  totalItems: 1,
  totalPages: 1,
  summary: { total: 1, inProgress: 1, completed: 0, draft: 0 },
};

/**
 * Mock functions for API ports and leaf presentation components.
 *
 * @remarks
 * Real application hooks run against isolated data while UI boundaries expose
 * their callbacks for focused composition tests.
 *
 */
const appMocks = vi.hoisted(() => ({
  createEnvelope: vi.fn(),
  envelopeQueryStatus: vi.fn(),
  getCurrentSession: vi.fn(),
  updateSessionPreferences: vi.fn(),
  listEnvelopes: vi.fn(),
  overlayLayers: vi.fn(),
  page: vi.fn(),
  searchGlobal: vi.fn(),
  sidebar: vi.fn(),
  topbar: vi.fn(),
}));

vi.mock("@/app/composition/app-dependencies.js", () => ({
  appDependencies: appMocks,
  documentDependencies: null,
}));

vi.mock("@/modules/documents/presentation/index.js", () => ({
  ["DocumentsPage"]: vi.fn(),
}));

vi.mock("@/app/components/AppChrome.js", () => ({
  ["AppSidebar"]: appMocks.sidebar,
  ["AppTopbar"]: appMocks.topbar,
}));

vi.mock("@/app/components/AppOverlayLayers.js", () => ({
  ["AppOverlayLayers"]: appMocks.overlayLayers,
}));

vi.mock("@/app/components/AppPage.js", () => ({
  ["AppPage"]: appMocks.page,
}));

vi.mock(
  "@/modules/envelopes/presentation/components/EnvelopeQueryStatus.js",
  () => ({
    ["EnvelopeQueryStatus"]: appMocks.envelopeQueryStatus,
  }),
);

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: "workspace-a" }),
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
  }),
}));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

/**
 * Configures mocked chrome controls to expose layout callbacks.
 *
 * @remarks
 * The real app state and shell remain mounted around these isolated leaves.
 *
 * @returns Nothing; configures mocked sidebar and top-bar behavior.
 *
 */
function configureChromeMocks(): void {
  vi.mocked(appSidebar).mockImplementation(
    ({ isSidebarOpen, onCloseSidebar, onToggleOverlay }) => (
      <>
        <Button
          aria-expanded={isSidebarOpen}
          onClick={(event) => {
            onToggleOverlay(profileOverlayName, event.currentTarget);
          }}
        >
          {profileTriggerLabel}
        </Button>
        <Button onClick={onCloseSidebar}>{closeSidebarLabel}</Button>
      </>
    ),
  );

  vi.mocked(appTopbar).mockImplementation(
    ({ onOpenEnvelope, onOpenMenu, section }) => (
      <>
        <span>{section}</span>
        <Button onClick={onOpenMenu}>{openMenuLabel}</Button>
        <Button
          onClick={() => {
            onOpenEnvelope(envelopeListItem);
          }}
        >
          {openEnvelopeLabel}
        </Button>
      </>
    ),
  );
}

/**
 * Configures mock page controls to expose navigation and creation actions.
 *
 * @remarks
 * These controls verify that the application shell forwards page callbacks.
 *
 * @returns Nothing; configures mocked page and query-status behavior.
 *
 */
function configurePageMocks(): void {
  vi.mocked(appPage).mockImplementation(({ onNavigate, onNew }) => (
    <>
      <Button onClick={onNew}>{createEnvelopeLabel}</Button>
      <Button
        onClick={() => {
          onNavigate(AppSections.Documents);
        }}
      >
        {documentsSectionLabel}
      </Button>
    </>
  ));

  vi.mocked(envelopeQueryStatus).mockImplementation(({ onRetry }) => (
    <Button onClick={onRetry}>{retryQueryLabel}</Button>
  ));
}

/**
 * Configures overlay mocks to expose close behavior and selected state.
 *
 * @remarks
 * The captured props include the anchor retained by the application shell.
 *
 * @returns Nothing; configures the mocked overlay layer.
 *
 */
function configureOverlayMocks(): void {
  vi.mocked(appOverlayLayers).mockImplementation((props) => (
    <>
      <span data-testid={selectedOverlayTestId}>{props.overlay}</span>
      <Button onClick={props.onClose}>{closeOverlayLabel}</Button>
    </>
  ));
}

beforeEach(() => {
  vi.resetAllMocks();
  appMocks.createEnvelope.mockResolvedValue({ success: true });
  appMocks.getCurrentSession.mockResolvedValue(CURRENT_SESSION_FIXTURE);
  appMocks.updateSessionPreferences.mockResolvedValue(CURRENT_SESSION_FIXTURE);
  appMocks.listEnvelopes.mockResolvedValue(envelopeCollection);
  configureChromeMocks();
  configurePageMocks();
  configureOverlayMocks();
});

it("preserves popover anchors and closes overlays through the layout", async () => {
  renderApplication();
  await waitFor(() => {
    expect(appMocks.listEnvelopes).toHaveBeenCalledTimes(
      initialOverviewListCalls,
    );
  });
  fireEvent.click(screen.getByRole("button", { name: profileTriggerLabel }));
  const profileTrigger = screen.getByRole("button", {
    name: profileTriggerLabel,
  });
  expect(screen.getByTestId(selectedOverlayTestId)).toHaveTextContent(
    profileOverlayName,
  );
  expect(vi.mocked(appOverlayLayers).mock.lastCall?.[0]?.anchorElement).toBe(
    profileTrigger,
  );

  fireEvent.click(profileTrigger);
  expect(screen.getByTestId(selectedOverlayTestId)).toBeEmptyDOMElement();
  expect(
    vi.mocked(appOverlayLayers).mock.lastCall?.[0]?.anchorElement,
  ).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: createEnvelopeLabel }));
  expect(screen.getByTestId(selectedOverlayTestId)).toHaveTextContent(
    newEnvelopeOverlayName,
  );
  fireEvent.click(screen.getByRole("button", { name: closeOverlayLabel }));
  expect(screen.getByTestId(selectedOverlayTestId)).toBeEmptyDOMElement();
});

it("routes navigation, retry, and selected-envelope actions", async () => {
  renderApplication();
  await waitFor(() => {
    expect(appMocks.listEnvelopes).toHaveBeenCalledTimes(
      initialOverviewListCalls,
    );
  });

  fireEvent.click(screen.getByRole("button", { name: openMenuLabel }));
  expect(
    screen.getByRole("button", { name: profileTriggerLabel }),
  ).toHaveAttribute(sidebarExpandedAttribute, "true");
  fireEvent.click(screen.getByRole("button", { name: closeSidebarLabel }));
  expect(
    screen.getByRole("button", { name: profileTriggerLabel }),
  ).toHaveAttribute(sidebarExpandedAttribute, "false");

  fireEvent.click(screen.getByRole("button", { name: retryQueryLabel }));
  await waitFor(() => {
    expect(appMocks.listEnvelopes).toHaveBeenCalledTimes(listCallsAfterRetry);
  });

  fireEvent.click(screen.getByRole("button", { name: documentsSectionLabel }));
  expect(screen.getByText(AppSections.Documents)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: retryQueryLabel })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: openEnvelopeLabel }));
  expect(screen.getByTestId(selectedOverlayTestId)).toHaveTextContent(
    detailOverlayName,
  );
  expect(
    vi.mocked(appOverlayLayers).mock.lastCall?.[0]?.selectedEnvelope,
  ).toMatchObject({
    id: envelopeListItem.id,
    recipient: "mariana costa",
    status: "awaiting_signature",
  });
});

it("hides previous listing results while search text is debouncing", async () => {
  renderApplication();
  await waitFor(() => {
    expect(vi.mocked(appPage).mock.lastCall?.[0]?.hasEnvelopeData).toBe(true);
  });

  act(() => {
    vi.mocked(appPage).mock.lastCall?.[0]?.onNavigate(AppSections.Envelopes);
  });
  act(() => {
    vi.mocked(appPage).mock.lastCall?.[0]?.onSearch("new query");
  });

  expect(vi.mocked(appPage).mock.lastCall?.[0]).toMatchObject({
    envelopes: [],
    hasEnvelopeData: false,
    isPending: true,
    isSearchPending: true,
  });

  act(() => {
    vi.mocked(appPage).mock.lastCall?.[0]?.onSearch("");
  });
  expect(vi.mocked(appPage).mock.lastCall?.[0]).toMatchObject({
    envelopes: [expect.objectContaining({ id: envelopeListItem.id })],
    hasEnvelopeData: true,
    isPending: false,
  });
});

it("keeps error presentation instead of skeletons during an explicit retry", async () => {
  const failure = new EnvelopeListQueryError({
    errorCode: frontendErrorCodes.networkError,
    fieldErrors: [],
  });
  let hasFailed = false;
  appMocks.listEnvelopes.mockImplementation((query: ListEnvelopesQuery) => {
    const isAttentionQuery = query.status.includes("expiring_soon");
    if (isAttentionQuery) {
      return Promise.resolve(envelopeCollection);
    }
    if (!hasFailed) {
      hasFailed = true;
      return Promise.reject(failure);
    }
    return new Promise<EnvelopeCollection>(vi.fn());
  });

  renderApplication();
  await waitFor(() => {
    expect(vi.mocked(envelopeQueryStatus).mock.lastCall?.[0]?.errorCode).toBe(
      frontendErrorCodes.networkError,
    );
  });
  fireEvent.click(screen.getByRole("button", { name: retryQueryLabel }));
  await waitFor(() => {
    expect(vi.mocked(envelopeQueryStatus).mock.lastCall?.[0]).toMatchObject({
      errorCode: frontendErrorCodes.networkError,
      isFetching: true,
    });
    expect(vi.mocked(appPage).mock.lastCall?.[0]).toMatchObject({
      hasEnvelopeData: false,
      isPending: false,
      isQueryError: true,
    });
  });
});
