import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import type { NexSignVaultLanguage } from "@/i18n/resources.js";
import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";
import {
  mapEnvelopeListItem,
  statusTranslationKeys,
} from "@/modules/envelopes/presentation/index.js";
import type { GlobalSearchPort } from "@/modules/global-search/application/index.js";

import type {
  CommandSearchGroup,
  CommandSearchStatus,
  CommandSearchTriggerProps,
} from "@nex-ui/react";
import type { ReactNode } from "react";

/**
 * Score assigned to exact page-title matches.
 *
 * @remarks
 * Exact page-title matches rank ahead of every other match.
 *
 */
const EXACT_TITLE_SCORE = 0;
/**
 * Score assigned to page-title prefix matches.
 *
 * @remarks
 * Prefix matches rank after exact title matches.
 *
 */
const TITLE_PREFIX_SCORE = 1;
/**
 * Score assigned to partial page-title matches.
 *
 * @remarks
 * Partial title matches rank after prefix matches.
 *
 */
const TITLE_PARTIAL_SCORE = 2;
/**
 * Score assigned to page-description and alias matches.
 *
 * @remarks
 * Description and alias matches rank after title matches.
 *
 */
const CONTENT_MATCH_SCORE = 3;

/**
 * Describes one real application page available as a local search result.
 *
 * @remarks
 * This shell-owned catalog is the only local source of page results.
 *
 * @typeParam TValue - Destination value owned by the application shell.
 *
 */
export interface GlobalSearchPage<TValue> {
  /**
   * Stable page identifier unique within the page catalog.
   *
   * @remarks The identifier also keeps result option ids deterministic.
   *
   */
  readonly id: string;
  /**
   * Localized visible page name.
   *
   * @remarks Page titles participate in exact, prefix, and partial matching.
   *
   */
  readonly title: string;
  /**
   * Localized page summary and additional searchable terms.
   *
   * @remarks Description matches rank after title matches.
   *
   */
  readonly description: string;
  /**
   * Optional localized aliases included in page matching.
   *
   * @remarks Aliases let users find pages using alternate product wording.
   *
   */
  readonly searchTerms?: readonly string[];
  /**
   * Destination passed to the application navigation callback.
   *
   * @remarks The feature never constructs navigation URLs from result text.
   *
   */
  readonly value: TValue;
}

/**
 * Describes the public global-search behavior and application-owned callbacks.
 *
 * @remarks
 * The shell injects navigation and data access rather than exposing routes here.
 *
 * @typeParam TPage - Destination type accepted by the application shell.
 *
 */
export interface GlobalSearchProps<TPage> {
  /**
   * Explicit workspace cache scope for server results.
   *
   * @remarks The same workspace identity is included in every query key.
   *
   */
  readonly workspaceId: string;
  /**
   * Port that queries persisted envelope records.
   *
   * @remarks Infrastructure remains injected by the app composition root.
   *
   */
  readonly search: GlobalSearchPort["search"];
  /**
   * Current navigable app pages.
   *
   * @remarks Demo-only records must not be added to this local catalog.
   *
   */
  readonly pages: readonly GlobalSearchPage<TPage>[];
  /**
   * Navigates after a page result is explicitly selected.
   *
   * @remarks Search text never causes automatic navigation.
   *
   */
  readonly onNavigatePage: (destination: TPage) => void;
  /**
   * Opens a selected persisted envelope without changing the current page.
   *
   * @remarks The shell owns mapping to the envelope detail view model.
   *
   */
  readonly onOpenEnvelope: (envelope: EnvelopeListItem) => void;
  /**
   * Whether the application keyboard shortcut may open the search.
   *
   * @remarks The shell disables it while another overlay owns keyboard input.
   *
   */
  readonly keyboardShortcutsEnabled: boolean;
  /**
   * Renders the app-owned trigger using the supplied anchor props.
   *
   * @remarks The public command-search primitive owns focus and popover behavior.
   *
   */
  readonly renderTrigger: (props: CommandSearchTriggerProps) => ReactNode;
}

/**
 * Describes a page or persisted envelope result selected by the user.
 *
 * @remarks
 * The discriminated union keeps each result bound to its owning callback.
 *
 * @typeParam TPage - Destination type accepted by the application shell.
 *
 */
export type GlobalSearchSelection<TPage> =
  | {
      /**
       * Identifies a real, navigable application page.
       *
       * @remarks Page destinations come from the shell-owned catalog.
       *
       */
      readonly type: "page";
      /**
       * Opaque destination value supplied by the app shell.
       *
       * @remarks The caller performs the actual navigation.
       *
       */
      readonly destination: TPage;
    }
  | {
      /**
       * Identifies a persisted envelope returned by the scoped API.
       *
       * @remarks Demo-only fixture rows are not represented by this branch.
       *
       */
      readonly type: "envelope";
      /**
       * Validated envelope data used to open its details.
       *
       * @remarks The caller owns the presentation mapping and overlay action.
       *
       */
      readonly envelope: EnvelopeListItem;
    };

/**
 * Removes accents and normalizes case for local page matching and query keys.
 *
 * @remarks The same normalized form is sent to the server search port.
 *
 * @param value - User input or localized page text.
 *
 * @returns Trimmed, accent-insensitive lowercase text.
 *
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .trim()
    .toLocaleLowerCase("en");
}

/**
 * Scores a page against a normalized query using the documented match order.
 *
 * @remarks Non-matching pages receive positive infinity and are filtered out.
 *
 * @typeParam TValue - Destination value owned by the application shell.
 *
 * @param page - Navigable page candidate.
 *
 * @param query - Normalized query text.
 *
 * @returns A stable match score or positive infinity.
 *
 */
function getPageMatchScore<TValue>(
  page: GlobalSearchPage<TValue>,
  query: string,
): number {
  const normalizedTitle = normalizeSearchText(page.title);
  const normalizedDescription = normalizeSearchText(
    [page.description, ...(page.searchTerms ?? [])].join(" "),
  );
  const matchesTitleExactly = normalizedTitle === query;
  const matchesTitlePrefix = normalizedTitle.startsWith(query);
  const matchesTitlePartially = normalizedTitle.includes(query);
  const matchesPageContent = normalizedDescription.includes(query);

  if (matchesTitleExactly) {
    return EXACT_TITLE_SCORE;
  }

  if (matchesTitlePrefix) {
    return TITLE_PREFIX_SCORE;
  }

  if (matchesTitlePartially) {
    return TITLE_PARTIAL_SCORE;
  }

  if (matchesPageContent) {
    return CONTENT_MATCH_SCORE;
  }

  return Number.POSITIVE_INFINITY;
}

/**
 * Finds real app pages whose localized content includes the current query.
 *
 * @remarks Equal-score results preserve their configured catalog order.
 *
 * @typeParam TValue - Destination value owned by the application shell.
 *
 * @param pages - Navigable pages supplied by the shell.
 *
 * @param query - Normalized input value.
 *
 * @returns Matching pages sorted by relevance.
 *
 */
export function findMatchingPages<TValue>(
  pages: readonly GlobalSearchPage<TValue>[],
  query: string,
): readonly GlobalSearchPage<TValue>[] {
  return pages
    .map((page, index) => ({
      index,
      page,
      score: getPageMatchScore(page, query),
    }))
    .filter(({ score }) => {
      const hasPageMatch = Number.isFinite(score);

      return hasPageMatch;
    })
    .sort((left, right) => {
      const scoreDifference = left.score - right.score;
      const hasEqualScore = scoreDifference === 0;

      if (hasEqualScore) {
        return left.index - right.index;
      }

      return scoreDifference;
    })
    .map(({ page }) => page);
}

/**
 * Describes values needed to build caller-owned search result groups.
 *
 * @remarks
 * Only validated persisted envelopes and real shell pages are accepted.
 *
 * @typeParam TPage - Destination type accepted by the application shell.
 *
 */
interface GlobalSearchGroupInput<TPage> {
  /**
   * Pages matching the normalized current query.
   *
   * @remarks Only real navigable sections are supplied by the shell.
   *
   */
  readonly pages: readonly GlobalSearchPage<TPage>[];
  /**
   * Persisted results returned for the explicit workspace query.
   *
   * @remarks The API contract validates every envelope before this mapping.
   *
   */
  readonly envelopes: readonly EnvelopeListItem[];
  /**
   * Supported locale used for persisted envelope status text.
   *
   * @remarks Presentation models own localized labels and status variants.
   *
   */
  readonly language: NexSignVaultLanguage;
  /**
   * Explicit IANA timezone used for absolute timestamps.
   *
   * @remarks Search result dates match the selected global preference.
   *
   */
  readonly timeZone: string;
  /**
   * Translation function for the result group headings and statuses.
   *
   * @remarks UI copy remains owned by the application locale resources.
   *
   */
  readonly t: NexSignVaultTranslate;
}

/**
 * Builds translated page and persisted-envelope groups for the command list.
 *
 * @remarks Empty groups are omitted so the list only exposes selectable rows.
 *
 * @typeParam TPage - Destination type accepted by the application shell.
 *
 * @param input - Matching page results, persisted envelopes, and locale data.
 *
 * @returns Non-empty groups of explicitly selectable result values.
 *
 */
export function createGlobalSearchGroups<TPage>(
  input: GlobalSearchGroupInput<TPage>,
): readonly CommandSearchGroup<GlobalSearchSelection<TPage>>[] {
  const { envelopes, language, pages, t, timeZone } = input;
  const envelopeItems = envelopes.map((envelope) => {
    const viewModel = mapEnvelopeListItem(envelope, language, timeZone);

    return {
      id: `envelope-${envelope.id}`,
      label: envelope.title,
      description: envelope.recipientEmail,
      metadata: `${envelope.id} · ${t(statusTranslationKeys[viewModel.status])}`,
      icon: "file-signature" as const,
      value: { type: "envelope" as const, envelope },
    };
  });
  const pageItems = pages.map((page) => ({
    id: `page-${page.id}`,
    label: page.title,
    description: page.description,
    icon: "search" as const,
    value: { type: "page" as const, destination: page.value },
  }));
  const groups: CommandSearchGroup<GlobalSearchSelection<TPage>>[] = [];
  const hasEnvelopeItems = envelopeItems.length > 0;
  const hasPageItems = pageItems.length > 0;

  if (hasEnvelopeItems) {
    groups.push({
      id: "global-search-envelopes",
      label: t("search:groups.envelopes"),
      items: envelopeItems,
    });
  }

  if (hasPageItems) {
    groups.push({
      id: "global-search-pages",
      label: t("search:groups.pages"),
      items: pageItems,
    });
  }

  return groups;
}

/**
 * Describes the state used to determine localized global-search feedback.
 *
 * @remarks Page results may remain available during server loading or failure.
 *
 */
export interface GlobalSearchFeedbackInput {
  /**
   * Whether the normalized input meets the shared minimum query length.
   *
   * @remarks Short queries do not initiate API requests.
   *
   */
  readonly hasMinimumLength: boolean;
  /**
   * Whether the current input has completed its debounce interval.
   *
   * @remarks Old server results stay hidden until the new query is settled.
   *
   */
  readonly isQuerySettled: boolean;
  /**
   * Whether the server query is currently fetching.
   *
   * @remarks This is independent of locally matched page results.
   *
   */
  readonly isFetching: boolean;
  /**
   * Whether the server query failed.
   *
   * @remarks Local page results remain selectable when present.
   *
   */
  readonly isError: boolean;
  /**
   * Whether a local page result is available.
   *
   * @remarks Error and empty-state copy distinguishes pages from envelopes.
   *
   */
  readonly hasPageMatches: boolean;
  /**
   * Whether a persisted envelope result is available.
   *
   * @remarks A result status is used only when envelopes are present.
   *
   */
  readonly hasEnvelopeMatches: boolean;
  /**
   * Whether the server has additional persisted results beyond the limit.
   *
   * @remarks The status message tells users that the displayed list is capped.
   *
   */
  readonly hasMore: boolean;
  /**
   * Current normalized input value.
   *
   * @remarks The empty value selects the initial idle-search message.
   *
   */
  readonly normalizedQuery: string;
  /**
   * The shared minimum query length.
   *
   * @remarks This value comes from the canonical search contract.
   *
   */
  readonly minimumQueryLength: number;
  /**
   * Maximum number of persisted matches requested from the server.
   *
   * @remarks This value comes from the canonical search contract.
   *
   */
  readonly resultLimit: number;
  /**
   * Localized message resolver for search feedback.
   *
   * @remarks Copy remains owned by the application translation namespace.
   *
   */
  readonly t: NexSignVaultTranslate;
}

/**
 * Resolves the state that controls global-search feedback.
 *
 * @remarks
 * Local page results do not alter loading or error status precedence.
 *
 * @param input - Query and server-result state.
 *
 * @returns The status currently presented by the command-search surface.
 *
 */
function getGlobalSearchStatus(
  input: GlobalSearchFeedbackInput,
): CommandSearchStatus {
  const hasMinimumLength = input.hasMinimumLength;
  const isSearchError = input.isError;
  const hasEnvelopeMatches = input.hasEnvelopeMatches;

  if (!hasMinimumLength) {
    return "idle";
  }

  const isWaitingForDebounce = !input.isQuerySettled;
  const isLoading = isWaitingForDebounce || input.isFetching;

  if (isLoading) {
    return "loading";
  }

  if (isSearchError) {
    return "error";
  }

  if (hasEnvelopeMatches) {
    return "results";
  }

  return "empty";
}

/**
 * Throws when an unhandled search status reaches an exhaustive switch.
 *
 * @remarks
 * Compile-time exhaustiveness prevents unsupported UI states from being hidden.
 *
 * @param status - Status left after all supported variants are handled.
 *
 * @throws {Error} If a new status has no localized message branch.
 *
 * @returns This function always throws.
 *
 */
function assertNeverSearchStatus(status: never): never {
  throw new Error(`Unhandled global-search status: ${String(status)}`);
}

/**
 * Resolves the localized idle-state prompt.
 *
 * @remarks
 * Empty input and too-short input explain the same minimum-length requirement.
 *
 * @param input - Current query and translation context.
 *
 * @returns Localized guidance for starting a search.
 *
 */
function getIdleStatusMessage(input: GlobalSearchFeedbackInput): string {
  const hasEmptyQuery = input.normalizedQuery.length === 0;
  const idleMessageKey = hasEmptyQuery
    ? "search:status.idle"
    : "search:status.minimumLength";

  return input.t(idleMessageKey, {
    minimum: input.minimumQueryLength,
  });
}

/**
 * Resolves the localized server-error message.
 *
 * @remarks
 * Matching local pages remain usable when the envelope request fails.
 *
 * @param input - Current page-match and translation context.
 *
 * @returns Error guidance with or without matching pages.
 *
 */
function getErrorStatusMessage(input: GlobalSearchFeedbackInput): string {
  const hasPageMatches = input.hasPageMatches;
  const errorMessageKey = hasPageMatches
    ? "search:status.errorWithPages"
    : "search:status.error";

  return input.t(errorMessageKey);
}

/**
 * Resolves the localized empty-results message.
 *
 * @remarks
 * Matching local pages distinguish an empty envelope result from total emptiness.
 *
 * @param input - Current page-match and translation context.
 *
 * @returns Empty-state guidance for the available result groups.
 *
 */
function getEmptyStatusMessage(input: GlobalSearchFeedbackInput): string {
  const hasPageMatches = input.hasPageMatches;
  const emptyMessageKey = hasPageMatches
    ? "search:status.noEnvelopeMatches"
    : "search:status.empty";

  return input.t(emptyMessageKey);
}

/**
 * Resolves result-state copy when the server truncates its response.
 *
 * @remarks
 * Complete results require no additional status message.
 *
 * @param input - Server pagination state, result limit, and translator.
 *
 * @returns Truncation guidance or an empty string.
 *
 */
function getResultsStatusMessage(input: GlobalSearchFeedbackInput): string {
  const hasAdditionalResults = input.hasMore;

  if (hasAdditionalResults) {
    return input.t("search:status.moreResults", {
      count: input.resultLimit,
    });
  }

  return "";
}

/**
 * Resolves the localized text for one command-search status.
 *
 * @remarks
 * Error and empty-state copy preserves visibility of local page results.
 *
 * @param status - Current command-search status.
 *
 * @param input - Query, result availability, limits, and translator.
 *
 * @returns Localized status copy or an empty result-state message.
 *
 */
function getGlobalSearchStatusMessage(
  status: CommandSearchStatus,
  input: GlobalSearchFeedbackInput,
): string {
  switch (status) {
    case "idle":
      return getIdleStatusMessage(input);
    case "loading":
      return input.t("search:status.loading");
    case "error":
      return getErrorStatusMessage(input);
    case "empty":
      return getEmptyStatusMessage(input);
    case "results":
      return getResultsStatusMessage(input);
    default:
      return assertNeverSearchStatus(status);
  }
}

/**
 * Resolves the search state and localized status message.
 *
 * @remarks
 * Loading and error feedback do not discard locally matched pages.
 *
 * @param input - Current query, result availability, and translation context.
 *
 * @returns A command-search status and its associated localized message.
 *
 */
export function getGlobalSearchFeedback(input: GlobalSearchFeedbackInput): {
  /**
   * Resolved command-search UI state.
   *
   * @remarks Loading and errors take precedence over result availability.
   *
   */
  readonly status: CommandSearchStatus;
  /**
   * Localized message associated with the resolved state.
   *
   * @remarks Results may use an empty message when no extra status is needed.
   *
   */
  readonly message: string;
} {
  const status = getGlobalSearchStatus(input);
  const message = getGlobalSearchStatusMessage(status, input);

  return { message, status };
}
