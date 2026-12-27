import { globalSearchConstraints } from "@nexsignvault/contracts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import {
  createGlobalSearchGroups,
  findMatchingPages,
  getGlobalSearchFeedback,
  type GlobalSearchProps,
} from "@/modules/global-search/presentation/components/global-search-model.js";
import { useGlobalSearchInput } from "@/modules/global-search/presentation/hooks/use-global-search-input.js";
import { useGlobalSearchQuery } from "@/modules/global-search/presentation/hooks/use-global-search-query.js";
import { useEffectiveTimeZone } from "@/shared/timezone/TimeZonePreferenceProvider.js";

/**
 * Distinguishes initial search loading from retrying a displayed error.
 *
 * @remarks
 * Retry feedback remains attached to the existing error instead of skeletons.
 *
 * @param state - Query state containing fetching and retry flags.
 *
 * @returns Whether loading should replace the current search feedback.
 *
 */
function isInitialSearchFeedback(
  state: ReturnType<typeof useGlobalSearchQuery>,
) {
  return state.isFetching && !state.isRetrying;
}

/**
 * Creates the shared global-search query payload.
 *
 * @remarks The debounced text and contract limit are stable across result modes.
 *
 * @param debouncedQuery - Debounced search text ready for a request.
 *
 * @returns Query object accepted by the search port.
 *
 */
function createSearchQuery(debouncedQuery: string) {
  return {
    q: debouncedQuery,
    limit: globalSearchConstraints.defaultResultLimit,
  };
}

/**
 * Coordinates local page matches with workspace-scoped envelope results.
 *
 * @remarks The returned state is presentation-ready and owns no navigation.
 *
 * @typeParam TPage - Destination type accepted by the application shell.
 *
 * @param props - Workspace, search port, real pages, and selection callbacks.
 *
 * @returns Search input state, grouped results, localized feedback, and retry.
 *
 */
export function useGlobalSearchController<TPage>(
  props: GlobalSearchProps<TPage>,
) {
  const { language, t } = useNexSignVaultTranslation();
  const { zone } = useEffectiveTimeZone();
  const input = useGlobalSearchInput(props.keyboardShortcutsEnabled);
  const hasMinimumLength = input.hasMinimumLength;
  const matchingPages = hasMinimumLength
    ? findMatchingPages(props.pages, input.normalizedQuery)
    : [];
  const isQueryValid = hasMinimumLength && input.isQuerySettled;
  const query = createSearchQuery(input.debouncedQuery);
  const searchState = useGlobalSearchQuery({
    enabled: input.isOpen && isQueryValid,
    query,
    search: props.search,
    workspaceId: props.workspaceId,
  });
  const envelopes = isQueryValid ? (searchState.data?.items ?? []) : [];
  const groups = createGlobalSearchGroups({
    envelopes,
    language,
    pages: matchingPages,
    timeZone: zone,
    t,
  });
  const hasPageMatches = matchingPages.length > 0;
  const feedback = getGlobalSearchFeedback({
    hasEnvelopeMatches: envelopes.length > 0,
    hasMinimumLength: input.hasMinimumLength,
    hasMore: searchState.data?.hasMore === true,
    hasPageMatches,
    isError: searchState.isError,
    isFetching: isInitialSearchFeedback(searchState),
    isQuerySettled: input.isQuerySettled,
    minimumQueryLength: globalSearchConstraints.minimumQueryLength,
    normalizedQuery: input.normalizedQuery,
    resultLimit: globalSearchConstraints.defaultResultLimit,
    t,
  });

  return {
    ...input,
    groups,
    onRetry: searchState.retry,
    isRetrying: searchState.isRetrying,
    status: feedback.status,
    statusMessage: feedback.message,
  };
}
