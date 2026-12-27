import { Button, Icon } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ApiErrorCode } from "@/shared/errors/client-error-codes.js";

/**
 * Describes exceptional feedback for envelope server state.
 *
 * @remarks
 * Failures use the stable error-code translation namespace.
 *
 */
interface EnvelopeQueryStatusProps {
  /**
   * Whether any collection request is currently running.
   *
   * @remarks
   * This includes background refresh and automatic retries.
   *
   */
  readonly isFetching: boolean;

  /**
   * Whether TanStack Query paused the request, such as while offline.
   *
   * @remarks
   * Paused feedback is shown without discarding cached collection data.
   *
   */
  readonly isPaused: boolean;

  /**
   * Stable error code from a failed collection query.
   *
   * @remarks
   * Missing code indicates there is no query error to display.
   *
   */
  readonly errorCode: ApiErrorCode | undefined;

  /**
   * Retries the current server query.
   *
   * @remarks
   * The query cache owns request and retry state.
   *
   */
  readonly onRetry: () => void;
}

/**
 * Renders connectivity and error feedback for the envelope collection.
 *
 * @param props - Query state and retry action.
 *
 * @param props.isFetching - Whether a collection request is running.
 *
 * @param props.isPaused - Whether the active request is paused by query policy.
 *
 * @param props.errorCode - Stable code for a failed collection request.
 *
 * @param props.onRetry - Action that refetches the collection.
 *
 * @returns The status element, or `null` when the query is successful.
 *
 * @remarks
 * Ordinary pending and refresh states belong to the affected content regions.
 * Error codes are translated without exposing server diagnostics.
 *
 */
export function EnvelopeQueryStatus({
  isFetching,
  isPaused,
  errorCode,
  onRetry,
}: EnvelopeQueryStatusProps) {
  const { t } = useNexSignVaultTranslation();
  const hasError = errorCode !== undefined;

  if (isPaused) {
    const connectionLabel = t("common:app.waitingForConnection");
    return (
      <div
        aria-label={connectionLabel}
        className="envelope-query-status"
        role="status"
      >
        {connectionLabel}
      </div>
    );
  }

  if (hasError) {
    return (
      <div
        aria-live="assertive"
        className="envelope-query-status envelope-query-error"
        role="alert"
      >
        <Icon aria-hidden="true" name="alert-circle" size={18} />
        <span>{t(`errors:${errorCode}`)}</span>
        <Button
          loading={isFetching}
          loadingLabel={t("common:app.retryingEnvelopeQuery")}
          onClick={onRetry}
          variant="secondary"
        >
          {t("common:actions.retry")}
        </Button>
      </div>
    );
  }

  return null;
}
