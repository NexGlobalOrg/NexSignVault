import { MotionProvider } from "@nex-ui/react";
import { Suspense, createElement, useState } from "react";

import { AppTopbar } from "@/app/components/AppChrome.js";
import { AppNotFoundPage } from "@/app/components/AppNotFoundPage.js";
import { AppPage } from "@/app/components/AppPage.js";
import {
  AppOverlayRegion,
  AppSidebarRegion,
} from "@/app/components/AppShellRegions.js";
import {
  contactsPage,
  documentsPage,
  settingsPage,
  templatesPage,
} from "@/app/components/lazy-pages.js";
import { TimeZoneAwareAppContent } from "@/app/components/TimeZoneAwareAppContent.js";
import {
  appDependencies,
  documentDependencies,
  templateDependencies,
  contactDependencies,
} from "@/app/composition/app-dependencies.js";
import { useAppState } from "@/app/hooks/use-app-state.js";
import { AppSections, isResourceSection } from "@/app/navigation.js";
import { useDashboardAttention } from "@/modules/dashboard/presentation/index.js";
import {
  EnvelopeQueryStatus,
  mapEnvelopeListItem,
  type Envelope,
} from "@/modules/envelopes/presentation/index.js";
import { RoutePageFallback } from "@/shared/components/RoutePageFallback.js";
import { useEffectiveTimeZone } from "@/shared/timezone/TimeZonePreferenceProvider.js";

/**
 * Captures the state and handlers exposed by the application hook.
 *
 * @remarks
 * Layout components consume this derived type without owning the state.
 *
 */
export type AppState = ReturnType<typeof useAppState>;

/**
 * Describes the state needed to render envelope-query feedback.
 *
 * @remarks
 * The application state hook provides query status and retry behavior.
 *
 */
interface AppEnvelopeQueryStatusProps {
  /**
   * Current application state.
   *
   * @remarks
   * Query fields and retry behavior are read from this value.
   *
   */
  readonly state: AppState;
}

/**
 * Renders envelope-query connectivity and error feedback.
 *
 * @remarks
 * Retry behavior is delegated to the application state hook.
 *
 * @param root0 - State used to render query feedback.
 *
 * @param root0.state - Current query state and retry handler.
 *
 * @returns The envelope-query status element.
 *
 */
function AppEnvelopeQueryStatus({ state }: AppEnvelopeQueryStatusProps) {
  return (
    <EnvelopeQueryStatus
      errorCode={state.errorCode}
      isFetching={state.isFetching}
      isPaused={state.isPaused}
      onRetry={state.retryEnvelopeQuery}
    />
  );
}

/**
 * Describes the state used to render the main page content.
 *
 * @remarks
 * The content combines query feedback with the active section.
 *
 */
interface AppPageContentProps {
  /**
   * Current application state.
   *
   * @remarks
   * Page and query presentation read their state from this value.
   *
   */
  readonly state: AppState;
  /**
   * Display-ready envelope view models.
   *
   * @remarks
   * The app composition root maps validated API records for UI consumers.
   *
   */
  readonly envelopes: readonly Envelope[];
}

/**
 * Resolves the displayed pending and error states for the current search.
 *
 * @remarks
 * A retry retains its failed presentation; a new unsettled search hides it.
 *
 * @param state - Query and error state from the application hook.
 *
 * @param isUnsettled - Whether the visible search differs from its query.
 *
 * @returns Error and initial-loading flags for the displayed results.
 *
 */
function getQueryPresentation(state: AppState, isUnsettled: boolean) {
  const hasCurrentError = state.errorCode !== undefined && !isUnsettled;
  return {
    isPending: isUnsettled || (state.isPending && !hasCurrentError),
    isQueryError: !isUnsettled && (state.isQueryError || hasCurrentError),
  };
}

/**
 * Keeps results and errors tied to the search text that produced them.
 *
 * @remarks
 * A changed listing search hides previous-key data only until its debounce
 * settles; overview content and matching cached results are unaffected.
 *
 * @param state - Query and immediate search state.
 *
 * @param envelopes - Display-ready records from the current query.
 *
 * @returns Page presentation values for settled or debouncing search text.
 *
 */
function getCurrentListingPresentation(
  state: AppState,
  envelopes: readonly Envelope[],
) {
  const isUnsettled =
    state.section === AppSections.Envelopes && state.hasPendingSearch;
  return {
    envelopes: isUnsettled ? [] : envelopes,
    hasData: state.hasData && !isUnsettled,
    ...getQueryPresentation(state, isUnsettled),
    shouldShowStatus: !isResourceSection(state.section) && !isUnsettled,
  };
}

/**
 * Composes the overview's independently scoped attention request.
 *
 * @remarks
 * Inactive sections do not initiate an attention fetch.
 *
 * @param state - Active section, workspace and display locale.
 *
 * @returns Attention data and its retryable query feedback.
 *
 */
function useOverviewAttention(state: AppState) {
  const { zone } = useEffectiveTimeZone();
  return useDashboardAttention({
    active: state.section === AppSections.Overview,
    language: state.language,
    timeZone: zone,
    list: appDependencies.listEnvelopes,
    workspaceId: state.workspaceId,
  });
}

/**
 * Renders query feedback and the active page inside the main panel.
 *
 * @remarks
 * Page actions delegate to the supplied application state handlers.
 *
 * @param props - Current page state and display-ready envelopes.
 *
 * @param props.state - State and handlers for the active page.
 *
 * @param props.envelopes - Display-ready envelope view models.
 *
 * @returns The scrollable page content.
 *
 */
function AppPageContent({ state, envelopes }: AppPageContentProps) {
  const presentation = getCurrentListingPresentation(state, envelopes);
  const shouldShowListingStatus = presentation.shouldShowStatus;
  const attention = useOverviewAttention(state);
  const shouldShowAttentionStatus = attention.showStatus;

  return (
    <div className="page-scroll">
      {shouldShowListingStatus && <AppEnvelopeQueryStatus state={state} />}
      {shouldShowAttentionStatus && (
        <EnvelopeQueryStatus {...attention.status} />
      )}
      <AppPage
        activeFilter={state.activeFilter}
        attention={attention.data}
        completedCount={state.completedCount}
        draftCount={state.draftCount}
        envelopes={presentation.envelopes}
        hasEnvelopeData={presentation.hasData}
        isPending={presentation.isPending}
        isQueryError={presentation.isQueryError}
        isSearchPending={state.isSearchPending}
        onPageChange={state.onPageChange}
        onFilter={state.onFilter}
        onNavigate={state.changeSection}
        onNew={() => {
          state.setOverlay("new");
        }}
        onOpen={state.openEnvelope}
        onSearch={state.onSearch}
        firstName={state.session?.user.firstName}
        page={state.page}
        pageSize={state.pageSize}
        pageSizeOptions={state.pageSizeOptions}
        onPageSizeChange={state.onPageSizeChange}
        sort={{ key: state.sortBy, direction: state.sortOrder }}
        onSortChange={(sort) => {
          state.onSortChange(sort.key, sort.direction);
        }}
        isFetching={state.isFetching}
        appliedStatuses={state.appliedStatuses}
        onApplyStatusFilters={state.onApplyStatusFilters}
        pendingCount={state.pendingCount}
        search={state.search}
        section={state.section}
        totalItems={state.totalItems}
      />
    </div>
  );
}

/**
 * Selects the workspace document library or the existing application pages.
 *
 * @remarks
 * Document operations are injected at the application composition boundary.
 *
 * @param props - Current application state and envelope presentation.
 *
 * @returns The selected scrollable page.
 *
 */
function ActivePageContent(props: AppPageContentProps) {
  const { state } = props;
  const isDocuments = state.section === AppSections.Documents;
  const isTemplates = state.section === AppSections.Templates;
  const isContacts = state.section === AppSections.Contacts;
  const isSettings = state.section === AppSections.Settings;
  if (isSettings)
    return (
      <div className="page-scroll">
        {createElement(settingsPage, {
          preferences: state.session?.preferences ?? {
            language: state.language,
            timeZone: { mode: "automatic" },
          },
          updatePreferences: state.updatePreferences,
        })}
      </div>
    );
  if (isDocuments)
    return (
      <div className="page-scroll">
        {createElement(documentsPage, {
          documents: documentDependencies,
          onSearch: state.onSearch,
          search: state.search,
          workspaceId: state.workspaceId,
        })}
      </div>
    );
  if (isTemplates)
    return createElement(templatesPage, {
      key: state.workspaceId,
      templates: templateDependencies,
      onUseTemplate: () => {
        state.setOverlay("new");
      },
      onSearch: state.onSearch,
      search: state.search,
      workspaceId: state.workspaceId,
    });
  if (isContacts)
    return createElement(contactsPage, {
      key: state.workspaceId,
      contacts: contactDependencies,
      onSearch: state.onSearch,
      search: state.search,
      workspaceId: state.workspaceId,
    });
  return <AppPageContent {...props} />;
}

/**
 * Renders the top bar and active page within the main panel.
 *
 * @remarks
 * Actions delegate to the supplied application state handlers.
 *
 * @param root0 - State used to render and operate the main panel.
 *
 * @param root0.state - Current application state and handlers.
 *
 * @param root0.envelopes - Display-ready envelope view models.
 *
 * @param root0.onToggleOverlay - Overlay toggle carrying its activating button.
 *
 * @returns The main panel element.
 *
 */
function AppMainPanel({
  state,
  envelopes,
  onToggleOverlay,
}: {
  /**
   * State and handlers for the panel.
   *
   * @remarks
   * The owning application hook supplies this value.
   *
   */
  readonly state: AppState;
  /**
   * Display-ready envelope view models.
   *
   * @remarks
   * The app composition root maps validated API records for UI consumers.
   *
   */
  readonly envelopes: readonly Envelope[];
  /**
   * Passes the activated trigger to the anchored popover.
   *
   * @remarks
   * The trigger is retained for positioning and focus restoration.
   *
   */
  readonly onToggleOverlay: (
    overlay: Exclude<AppState["overlay"], null>,
    anchorElement: HTMLElement,
  ) => void;
}) {
  const { zone } = useEffectiveTimeZone();
  return (
    <main className="main-panel">
      <AppTopbar
        isSidebarOpen={state.isSidebarOpen}
        onNavigate={state.changeSection}
        onOpenEnvelope={(item) => {
          state.openEnvelope(mapEnvelopeListItem(item, state.language, zone));
        }}
        onOpenMenu={() => {
          state.setSidebarOpen(true);
        }}
        onToggleOverlay={onToggleOverlay}
        overlay={state.overlay}
        searchGlobal={state.searchGlobal}
        section={state.section}
        session={state.session}
        workspaceId={state.workspaceId}
      />
      <Suspense fallback={<RoutePageFallback />}>
        <ActivePageContent envelopes={envelopes} state={state} />
      </Suspense>
    </main>
  );
}

/**
 * Owns the anchor lifecycle for trigger-positioned application popovers.
 *
 * @remarks
 * The anchor is cleared whenever its overlay closes or toggles off.
 *
 * @param state - Application state that owns the selected overlay.
 *
 * @returns The current anchor and overlay callbacks.
 *
 */
function usePopoverAnchor(state: AppState) {
  const [anchorElement, setAnchorElement] = useState<HTMLElement | null>(null);

  /**
   * Toggles an overlay and records the trigger used to open it.
   *
   * @remarks
   * The anchor is cleared when the active overlay is toggled off.
   *
   * @param overlay - Overlay selected by the activating control.
   *
   * @param nextAnchorElement - Button that opened the overlay.
   *
   * @returns Nothing; updates the overlay and its current trigger.
   *
   */
  function toggleOverlay(
    overlay: Exclude<AppState["overlay"], null>,
    nextAnchorElement: HTMLElement,
  ): void {
    const isSameOverlayOpen = state.overlay === overlay;

    setAnchorElement(isSameOverlayOpen ? null : nextAnchorElement);
    state.toggleOverlay(overlay);
  }

  /**
   * Clears the popover trigger and closes the active overlay.
   *
   * @remarks
   * Clearing the anchor prevents stale trigger reuse after dismissal.
   *
   * @returns Nothing; closes the active overlay.
   *
   */
  function closeOverlay(): void {
    setAnchorElement(null);
    state.setOverlay(null);
  }

  return { anchorElement, closeOverlay, toggleOverlay };
}

/**
 * Composes the sidebar, main panel, and overlay layers.
 *
 * @remarks
 * The supplied state coordinates navigation, overlays, and envelope actions.
 *
 * @param root0 - State used by the application layout.
 *
 * @param root0.state - Current application state and handlers.
 *
 * @param root0.envelopes - Display-ready envelope view models.
 *
 * @returns The application shell element.
 *
 */
/**
 * Composes the sidebar, main panel and overlay region.
 *
 * @remarks
 * It owns no business state and forwards the supplied shell state.
 *
 * @param props - Application state and envelope view models.
 *
 * @param props.state - Shell state and handlers.
 *
 * @param props.envelopes - Display-ready envelope view models.
 *
 * @returns The complete application shell layout.
 *
 */
function AppLayout({
  state,
  envelopes,
}: {
  /**
   * State and handlers shared by the shell.
   *
   * @remarks
   * The owning application hook supplies this value.
   *
   */
  readonly state: AppState;
  /**
   * Display-ready envelope view models.
   *
   * @remarks
   * The app composition root maps validated API records for UI consumers.
   *
   */
  readonly envelopes: readonly Envelope[];
}) {
  const { anchorElement, closeOverlay, toggleOverlay } =
    usePopoverAnchor(state);
  return (
    <div className="app-shell">
      <AppSidebarRegion state={state} toggleOverlay={toggleOverlay} />
      <AppMainPanel
        envelopes={envelopes}
        onToggleOverlay={toggleOverlay}
        state={state}
      />
      <AppOverlayRegion
        anchorElement={anchorElement}
        closeOverlay={closeOverlay}
        state={state}
      />
    </div>
  );
}

/**
 * Resolves the session authorized for the current workspace.
 *
 * @remarks Access failures keep application content unmounted.
 *
 * @param state - Current shell state.
 *
 * @returns Valid session data for the active workspace, or undefined.
 *
 */
function getAuthorizedActiveSession(
  state: AppState,
): NonNullable<AppState["session"]> | undefined {
  const session = state.session;
  const isSessionMissing = session === undefined;
  if (isSessionMissing) return undefined;
  const isAccessFailure =
    state.sessionErrorCode === "UNAUTHENTICATED" ||
    state.sessionErrorCode === "PERMISSION_DENIED" ||
    state.sessionErrorCode === "WORKSPACE_NOT_FOUND";
  if (isAccessFailure) return undefined;
  const isWorkspaceMatch = session.activeWorkspace.id === state.workspaceId;
  return isWorkspaceMatch ? session : undefined;
}

/**
 * Initializes application state and renders the application shell.
 *
 * @remarks
 * Concrete capabilities are supplied by the application composition root.
 *
 * @returns The application layout element.
 *
 */
function App() {
  const state = useAppState(appDependencies);
  const isNotFound = state.isNotFound;
  const authorizedSession = getAuthorizedActiveSession(state);
  if (isNotFound) {
    return <AppNotFoundPage />;
  }
  const isSessionMissing = authorizedSession === undefined;
  if (isSessionMissing) {
    return null;
  }

  return (
    <TimeZoneAwareAppContent
      preference={authorizedSession.preferences.timeZone}
      state={state}
      renderContent={(envelopes) => (
        <MotionProvider mode="system">
          <AppLayout state={state} envelopes={envelopes} />
        </MotionProvider>
      )}
    />
  );
}

export default App;
