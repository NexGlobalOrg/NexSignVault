import {
  envelopeListConstraints,
  envelopeStatuses,
} from "@nexsignvault/contracts";
import type { ListEnvelopesQuery } from "@nexsignvault/validation/envelopes";

import type { NexSignVaultLanguage } from "@/i18n/resources.js";
import type { DashboardAttentionState } from "@/modules/dashboard/presentation/pages/Dashboard.js";
import type { EnvelopeListPort } from "@/modules/envelopes/application/index.js";
import {
  mapEnvelopeListItem,
  useEnvelopeListQuery,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Selects the first page of workspace records requiring attention.
 *
 * @remarks
 * The server returns the full matching total alongside this bounded page.
 *
 */
const attentionQuery: ListEnvelopesQuery = {
  page: envelopeListConstraints.defaultPage,
  pageSize: envelopeListConstraints.pageSizeOptions[0],
  sortBy: "updatedAt",
  sortOrder: "desc",
  status: [envelopeStatuses.awaitingSignature, envelopeStatuses.expiringSoon],
};

/**
 * Describes the workspace and dependencies for dashboard attention.
 *
 * @remarks
 * The application composition supplies the existing collection port.
 *
 */
interface DashboardAttentionOptions {
  /**
   * Enables the request only while the overview is active.
   *
   * @remarks
   * Cached values remain scoped to their workspace when the view changes.
   *
   */
  readonly active: boolean;
  /**
   * Collection port used for the workspace-scoped HTTP query.
   *
   * @remarks
   * The port validates the response before the hook maps its items.
   *
   */
  readonly list: EnvelopeListPort["list"];
  /**
   * Workspace identifier used for the query cache scope.
   *
   * @remarks
   * The HTTP adapter supplies the configured workspace to the server.
   *
   */
  readonly workspaceId: string;
  /**
   * Locale used to format envelope display values.
   *
   * @remarks
   * Locale changes remap cached results without changing the server query.
   *
   */
  readonly language: NexSignVaultLanguage;
  /**
   * Effective timezone used for absolute timestamp presentation.
   *
   * @remarks It is a display preference and does not affect the server query.
   *
   */
  readonly timeZone: string;
}

/**
 * Loads workspace attention independently of envelope-list controls.
 *
 * @remarks
 * Only awaiting-signature and expiring-soon statuses are requested. Error
 * feedback and retry state belong to this request rather than the list query.
 *
 * @param options - Workspace, collection port, activity and display locale.
 *
 * @returns Attention panel data and independently retryable query feedback.
 *
 */
export function useDashboardAttention(options: DashboardAttentionOptions) {
  const query = useEnvelopeListQuery({
    enabled: options.active,
    list: options.list,
    query: attentionQuery,
    workspaceId: options.workspaceId,
  });
  const hasFailure = query.errorCode !== undefined;
  const data: DashboardAttentionState = {
    hasEnvelopeData: query.hasData,
    hasEnvelopeDataError: query.isQueryError || hasFailure,
    isEnvelopeDataFetching: query.isFetching,
    isEnvelopeDataLoading: query.isInitialLoading,
    totalItems: query.totalItems,
    urgent: query.envelopes.map((item) =>
      mapEnvelopeListItem(item, options.language, options.timeZone),
    ),
  };
  return {
    data,
    showStatus: options.active && (hasFailure || query.isPaused),
    status: {
      errorCode: query.errorCode,
      isFetching: query.isFetching,
      isPaused: query.isPaused,
      onRetry: query.retryEnvelopeQuery,
    },
  };
}
