import { CommandSearch, type CommandSearchItem } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type {
  GlobalSearchProps,
  GlobalSearchSelection,
} from "@/modules/global-search/presentation/components/global-search-model.js";
import { useGlobalSearchController } from "@/modules/global-search/presentation/hooks/use-global-search-controller.js";

export type { GlobalSearchPage } from "@/modules/global-search/presentation/components/global-search-model.js";

/**
 * Stable base identifier used to connect the shortcut to its search input.
 *
 * @remarks Nex UI derives the actual input id by appending `-input`.
 *
 */
const GLOBAL_SEARCH_ID = "nexsignvault-global-search";

/**
 * Renders global page and persisted-envelope search in the app header.
 *
 * @remarks The app owns destinations and data access; Nex UI owns the surface.
 *
 * @typeParam TPage - Destination type accepted by the application shell.
 *
 * @param props - Workspace, search port, page catalog, and selection handlers.
 *
 * @param props.workspaceId - Current workspace cache scope.
 *
 * @param props.search - Port that searches persisted envelope records.
 *
 * @param props.pages - Navigable real pages available in the app.
 *
 * @param props.onNavigatePage - Callback for an explicitly selected page.
 *
 * @param props.onOpenEnvelope - Callback for a persisted-envelope selection.
 *
 * @param props.keyboardShortcutsEnabled - Whether Control/Meta+K may open search.
 *
 * @param props.renderTrigger - App-owned trigger renderer receiving anchor props.
 *
 * @returns The accessible anchored global-search surface.
 *
 */
export function GlobalSearch<TPage>(props: GlobalSearchProps<TPage>) {
  const search = useGlobalSearchController(props);
  const { t } = useNexSignVaultTranslation();

  /**
   * Routes the selected result to its owning application callback.
   *
   * @remarks Page and envelope selection remain explicit and independent.
   *
   * @param item - Selected grouped-search result.
   *
   * @returns Invokes only the callback matching the result kind.
   *
   */
  function handleSelect(
    item: CommandSearchItem<GlobalSearchSelection<TPage>>,
  ): void {
    const isPageResult = item.value.type === "page";

    if (isPageResult) {
      props.onNavigatePage(item.value.destination);
      return;
    }

    props.onOpenEnvelope(item.value.envelope);
  }

  return (
    <CommandSearch<GlobalSearchSelection<TPage>>
      clearLabel={t("search:clear")}
      groups={search.groups}
      id={GLOBAL_SEARCH_ID}
      inputLabel={t("search:inputLabel")}
      instructionsLabel={t("search:instructions")}
      label={t("search:title")}
      onOpenChange={search.handleOpenChange}
      onRetry={search.onRetry}
      onSelect={handleSelect}
      onValueChange={search.setQuery}
      open={search.isOpen}
      placeholder={t("search:placeholder")}
      renderTrigger={props.renderTrigger}
      resultsLabel={t("search:results")}
      retryLabel={t("search:retry")}
      retryLoadingLabel={t("search:status.loading")}
      retrying={search.isRetrying}
      status={search.status}
      statusMessage={search.statusMessage}
      value={search.query}
    />
  );
}
