import {
  inProgressEnvelopeStatuses,
  envelopeStatuses,
  type EnvelopeStatus,
} from "@nexsignvault/contracts";
import type {
  CreateEnvelopeRequest,
  EnvelopeCollection,
  EnvelopeListItem,
  ListEnvelopesQuery,
} from "@nexsignvault/validation/envelopes";
import type {
  GlobalSearchQuery as SearchQuery,
  GlobalSearchResponse,
} from "@nexsignvault/validation/search";
import { serializeUtcTimestamp } from "@nexsignvault/validation/time";

import type { EnvelopeRepository } from "@/envelopes/application/ports/envelope-repository.js";

/**
 * Represents workspace-scoped input for creating a draft envelope.
 *
 * @remarks
 * The application operation receives validated request data from its controller.
 *
 */
export interface CreateEnvelopeCommand {
  /**
   * Workspace that owns the new envelope.
   *
   * @remarks
   * Persistence adapters must never return the record to another workspace.
   *
   */
  readonly workspaceId: string;

  /**
   * Validated envelope title and recipient email.
   *
   * @remarks
   * Business text is persisted exactly after request normalization.
   *
   */
  readonly request: CreateEnvelopeRequest;
}

/**
 * Represents workspace and filter data for an envelope collection query.
 *
 * @remarks
 * Query parameters are normalized before the use case is invoked.
 *
 */
export interface ListEnvelopesCommand {
  /**
   * Workspace whose envelope records are requested.
   *
   * @remarks
   * The repository scopes every read to this identifier.
   *
   */
  readonly workspaceId: string;

  /**
   * Validated filter, search, pagination, and sorting criteria.
   *
   * @remarks
   * Defaults have already been applied by shared request validation.
   *
   */
  readonly query: ListEnvelopesQuery;
}

/**
 * Creates a new draft through the envelope repository.
 *
 * @remarks
 * The clock is injectable so tests can assert deterministic timestamps.
 *
 * @param repository - Workspace-scoped persistence port.
 *
 * @param clock - Source of the creation timestamp.
 *
 * @returns An application operation that persists a validated draft.
 *
 */
export function createEnvelopeUseCase(
  repository: EnvelopeRepository,
  clock: () => Date = () => new Date(),
): (command: CreateEnvelopeCommand) => Promise<EnvelopeListItem> {
  return async function createEnvelope(
    command: CreateEnvelopeCommand,
  ): Promise<EnvelopeListItem> {
    const timestamp = serializeUtcTimestamp(clock());
    return repository.create(command.workspaceId, command.request, timestamp);
  };
}

/**
 * Counts workspace envelopes by the list summary categories.
 *
 * @remarks
 * Counts are computed from the full workspace collection, independent of filters.
 *
 * @param envelopes - All records owned by the requested workspace.
 *
 * @returns Workspace-wide total, in-progress, completed, and draft counts.
 *
 */
function summarizeEnvelopes(envelopes: readonly EnvelopeListItem[]) {
  const inProgressCount = envelopes.filter((envelope) =>
    inProgressEnvelopeStatuses.includes(envelope.status),
  ).length;
  const completedCount = envelopes.filter(
    (envelope) => envelope.status === envelopeStatuses.completed,
  ).length;
  const draftCount = envelopes.filter(
    (envelope) => envelope.status === envelopeStatuses.draft,
  ).length;

  return {
    total: envelopes.length,
    inProgress: inProgressCount,
    completed: completedCount,
    draft: draftCount,
  };
}

/**
 * Checks whether one status satisfies the requested list filter.
 *
 * @remarks
 * Aggregate filters map to the product's existing active-state semantics.
 *
 * @param status - Status stored on an envelope.
 *
 * @param selectedStatuses - Status filters selected by the list query.
 *
 * @returns Whether the status belongs in the filtered collection.
 *
 */
function matchesStatus(
  status: EnvelopeStatus,
  selectedStatuses: ListEnvelopesQuery["status"],
): boolean {
  const isAllSelected = selectedStatuses.includes("all");
  if (isAllSelected) {
    return true;
  }

  const isInProgressSelected = selectedStatuses.includes("in_progress");
  if (isInProgressSelected) {
    return inProgressEnvelopeStatuses.includes(status);
  }

  return selectedStatuses.includes(status);
}

/**
 * Checks whether an envelope matches a case-insensitive search query.
 *
 * @remarks
 * Search includes the stable identifier, title, and recipient email.
 *
 * @param envelope - Record being considered for the collection.
 *
 * @param search - Normalized search query, if present.
 *
 * @returns Whether all searchable record text contains the query.
 *
 */
function matchesSearch(
  envelope: EnvelopeListItem,
  search: string | undefined,
): boolean {
  const hasSearch = search !== undefined && search.length > 0;
  if (!hasSearch) {
    return true;
  }

  const normalizedSearch = normalizeSearchText(search);
  const searchableText = normalizeSearchText(
    `${envelope.id} ${envelope.title} ${envelope.recipientEmail}`,
  );
  return searchableText.includes(normalizedSearch);
}

/**
 * Compares two identifier or sort-field values with stable ordering.
 *
 * @remarks
 * Equal primary values return zero so callers can apply a deterministic tie-breaker.
 *
 * @param leftValue - First value in the comparison.
 *
 * @param rightValue - Second value in the comparison.
 *
 * @returns A negative, zero, or positive comparator result.
 *
 */
function compareStringValues(leftValue: string, rightValue: string): number {
  const hasEqualValues = leftValue === rightValue;

  if (hasEqualValues) {
    return 0;
  }

  const isLeftValueFirst = leftValue < rightValue;

  if (isLeftValueFirst) {
    return -1;
  }

  return 1;
}

/**
 * Orders envelopes by the requested stable field and direction.
 *
 * @remarks
 * Identifier order provides a deterministic tie-breaker.
 *
 * @param left - First envelope in the comparison.
 *
 * @param right - Second envelope in the comparison.
 *
 * @param query - Normalized sorting criteria.
 *
 * @returns A negative, zero, or positive comparator result.
 *
 */
function compareEnvelopes(
  left: EnvelopeListItem,
  right: EnvelopeListItem,
  query: ListEnvelopesQuery,
): number {
  const isUpdatedAtSort = query.sortBy === "updatedAt";
  const leftValue = isUpdatedAtSort ? left.updatedAt : left.title.toLowerCase();
  const rightValue = isUpdatedAtSort
    ? right.updatedAt
    : right.title.toLowerCase();
  const primaryComparison = compareStringValues(leftValue, rightValue);
  const hasEqualSortValues = primaryComparison === 0;
  const baseComparison = hasEqualSortValues
    ? compareStringValues(left.id, right.id)
    : primaryComparison;
  const isDescending = query.sortOrder === "desc";

  return isDescending ? -baseComparison : baseComparison;
}

/**
 * Filters, summarizes, sorts, and paginates workspace envelope records.
 *
 * @remarks
 * All records are first loaded through the workspace-scoped repository port.
 *
 * @param repository - Workspace-scoped persistence port.
 *
 * @returns An application operation for validated list queries.
 *
 */
export function listEnvelopesUseCase(
  repository: EnvelopeRepository,
): (command: ListEnvelopesCommand) => Promise<EnvelopeCollection> {
  return async function listEnvelopes(
    command: ListEnvelopesCommand,
  ): Promise<EnvelopeCollection> {
    const allEnvelopes = await repository.findAll(command.workspaceId);
    const summary = summarizeEnvelopes(allEnvelopes);
    const filteredEnvelopes = allEnvelopes.filter((envelope) => {
      const matchesSelectedStatus = matchesStatus(
        envelope.status,
        command.query.status,
      );
      const matchesSearchText = matchesSearch(envelope, command.query.search);
      return matchesSelectedStatus && matchesSearchText;
    });
    const sortedEnvelopes = [...filteredEnvelopes].sort((left, right) =>
      compareEnvelopes(left, right, command.query),
    );
    const totalItems = sortedEnvelopes.length;
    const totalPages = Math.ceil(totalItems / command.query.pageSize);
    const lastPage = Math.max(totalPages, 1);
    const page = Math.min(command.query.page, lastPage);
    const firstItemIndex = (page - 1) * command.query.pageSize;
    const pageItems = sortedEnvelopes.slice(
      firstItemIndex,
      firstItemIndex + command.query.pageSize,
    );

    return {
      items: pageItems,
      page,
      pageSize: command.query.pageSize,
      totalItems,
      totalPages,
      summary,
    };
  };
}

/**
 * Represents workspace and normalized query data for global envelope search.
 *
 * @remarks
 * The controller validates both values before invoking this operation.
 *
 */
export interface SearchEnvelopesCommand {
  /**
   * Workspace whose persisted envelope records are searchable.
   *
   * @remarks
   * The repository receives this identity as an explicit scope.
   *
   */
  readonly workspaceId: string;
  /**
   * Normalized query and bounded result limit.
   *
   * @remarks
   * The shared contract validates these values before use-case invocation.
   *
   */
  readonly query: SearchQuery;
}

/**
 * Normalizes searchable text consistently for case- and accent-insensitive matching.
 *
 * @remarks
 * Query and envelope fields use the same normalization before scoring.
 *
 * @param value - Persisted envelope text or the user query.
 *
 * @returns Lowercase text without decomposed Unicode combining marks.
 *
 */
function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .toLocaleLowerCase("en");
}

/**
 * Highest relevance priority assigned to envelope identifier matches.
 *
 * @remarks
 * Identifier, title, and recipient priorities define global-search relevance.
 *
 */
const ENVELOPE_ID_SEARCH_PRIORITY = 0;
/**
 * Relevance priority assigned to envelope title matches.
 *
 * @remarks
 * Titles rank after identifier matches in global-search relevance.
 *
 */
const ENVELOPE_TITLE_SEARCH_PRIORITY = 3;
/**
 * Relevance priority assigned to recipient email matches.
 *
 * @remarks
 * Recipient matches rank after identifiers and titles.
 *
 */
const ENVELOPE_RECIPIENT_SEARCH_PRIORITY = 6;
/**
 * Ranking penalty applied when a field begins with the query.
 *
 * @remarks
 * Prefix and partial matches rank behind exact field matches.
 *
 */
const PREFIX_SEARCH_PENALTY = 1;
/**
 * Additional ranking penalty applied to partial field matches.
 *
 * @remarks
 * Partial field matches rank after exact and prefix matches.
 *
 */
const PARTIAL_SEARCH_PENALTY = 2;

/**
 * Scores one field for exact, prefix, or partial query matches.
 *
 * @remarks
 * Lower scores indicate stronger matches for the supplied field priority.
 *
 * @param field - Normalized field value being considered.
 *
 * @param query - Normalized user query.
 *
 * @param fieldPriority - Base ranking priority for this field.
 *
 * @returns A stable match score, or positive infinity when it does not match.
 *
 */
function getSearchFieldScore(
  field: string,
  query: string,
  fieldPriority: number,
): number {
  const isExactMatch = field === query;

  if (isExactMatch) {
    return fieldPriority;
  }

  const isPrefixMatch = field.startsWith(query);

  if (isPrefixMatch) {
    return fieldPriority + PREFIX_SEARCH_PENALTY;
  }

  const isPartialMatch = field.includes(query);

  if (isPartialMatch) {
    return fieldPriority + PARTIAL_SEARCH_PENALTY;
  }

  return Number.POSITIVE_INFINITY;
}

/**
 * Ranks an envelope by its strongest identifier, title, or recipient match.
 *
 * @remarks
 * Identifiers outrank titles, and titles outrank recipient email addresses.
 *
 * @param envelope - Persisted envelope candidate.
 *
 * @param query - Normalized query text.
 *
 * @returns The strongest field match score or positive infinity.
 *
 */
function getEnvelopeSearchScore(
  envelope: EnvelopeListItem,
  query: string,
): number {
  return Math.min(
    getSearchFieldScore(
      normalizeSearchText(envelope.id),
      query,
      ENVELOPE_ID_SEARCH_PRIORITY,
    ),
    getSearchFieldScore(
      normalizeSearchText(envelope.title),
      query,
      ENVELOPE_TITLE_SEARCH_PRIORITY,
    ),
    getSearchFieldScore(
      normalizeSearchText(envelope.recipientEmail),
      query,
      ENVELOPE_RECIPIENT_SEARCH_PRIORITY,
    ),
  );
}

/**
 * Finds, ranks, and limits persisted envelopes within one workspace.
 *
 * @remarks
 * Exact and prefix identifier matches rank before title and recipient matches.
 * Ties use descending update time and then ascending stable identifier.
 * The repository is always queried with the validated workspace identifier.
 *
 * @param repository - Workspace-scoped envelope persistence port.
 *
 * @returns An application operation for bounded global-search requests.
 *
 */
export function searchEnvelopesUseCase(
  repository: EnvelopeRepository,
): (command: SearchEnvelopesCommand) => Promise<GlobalSearchResponse> {
  return async function searchEnvelopes(
    command: SearchEnvelopesCommand,
  ): Promise<GlobalSearchResponse> {
    const query = normalizeSearchText(command.query.q);
    const allEnvelopes = await repository.findAll(command.workspaceId);
    const rankedMatches = allEnvelopes.flatMap((envelope) => {
      const score = getEnvelopeSearchScore(envelope, query);
      const hasSearchMatch = Number.isFinite(score);

      return hasSearchMatch ? [{ envelope, score }] : [];
    });
    const sortedMatches = rankedMatches.sort((left, right) => {
      const scoreComparison = left.score - right.score;
      const hasDifferentScores = scoreComparison !== 0;

      if (hasDifferentScores) {
        return scoreComparison;
      }

      const updatedAtComparison = compareStringValues(
        right.envelope.updatedAt,
        left.envelope.updatedAt,
      );
      const hasDifferentUpdateTimes = updatedAtComparison !== 0;

      if (hasDifferentUpdateTimes) {
        return updatedAtComparison;
      }

      return compareStringValues(left.envelope.id, right.envelope.id);
    });
    const total = sortedMatches.length;

    return {
      items: sortedMatches
        .slice(0, command.query.limit)
        .map(({ envelope }) => envelope),
      total,
      hasMore: total > command.query.limit,
    };
  };
}

/**
 * Represents workspace, envelope, and transition time for lifecycle actions.
 *
 * @remarks
 * The controller supplies a validated workspace and envelope identifier.
 *
 */
export interface TransitionEnvelopeCommand {
  /**
   * Workspace that owns the target envelope.
   *
   * @remarks
   * Use cases pass this identifier unchanged to the repository boundary.
   *
   */
  readonly workspaceId: string;
  /**
   * Stable identifier of the target envelope.
   *
   * @remarks
   * The repository confirms that the envelope belongs to the selected workspace.
   *
   */
  readonly envelopeId: string;
}

/**
 * Sends a draft envelope through the workspace-scoped repository.
 *
 * @remarks
 * The target status is owned by the application operation; persistence
 * validates the current state and rejects invalid transitions.
 *
 * @param repository - Workspace-scoped persistence port.
 *
 * @param clock - Source of the transition timestamp.
 *
 * @returns An operation that transitions a draft to awaiting signature.
 *
 */
export function sendEnvelopeUseCase(
  repository: EnvelopeRepository,
  clock: () => Date = () => new Date(),
): (command: TransitionEnvelopeCommand) => Promise<EnvelopeListItem> {
  return async function sendEnvelope(
    command: TransitionEnvelopeCommand,
  ): Promise<EnvelopeListItem> {
    return repository.transition({
      workspaceId: command.workspaceId,
      envelopeId: command.envelopeId,
      status: "awaiting_signature",
      timestamp: serializeUtcTimestamp(clock()),
    });
  };
}

/**
 * Cancels an envelope through the workspace-scoped repository.
 *
 * @remarks
 * The target status is owned by the application operation; persistence
 * validates whether cancellation is permitted for the current state.
 *
 * @param repository - Workspace-scoped persistence port.
 *
 * @param clock - Source of the transition timestamp.
 *
 * @returns An operation that transitions a cancellable envelope to cancelled.
 *
 */
export function cancelEnvelopeUseCase(
  repository: EnvelopeRepository,
  clock: () => Date = () => new Date(),
): (command: TransitionEnvelopeCommand) => Promise<EnvelopeListItem> {
  return async function cancelEnvelope(
    command: TransitionEnvelopeCommand,
  ): Promise<EnvelopeListItem> {
    return repository.transition({
      workspaceId: command.workspaceId,
      envelopeId: command.envelopeId,
      status: "cancelled",
      timestamp: serializeUtcTimestamp(clock()),
    });
  };
}
