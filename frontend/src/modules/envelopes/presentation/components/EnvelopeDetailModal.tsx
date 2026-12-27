import { Button, Icon, IconButton, MotionPresence } from "@nex-ui/react";
import { useRef, useState } from "react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { StatusBadge } from "@/modules/envelopes/presentation/components/StatusBadge.js";
import {
  EnvelopeDisplayStatuses,
  type Envelope,
} from "@/modules/envelopes/presentation/models/envelope.js";
import { useDialogFocus } from "@/shared/hooks/use-dialog-focus.js";

/**
 * Renders the detail panel header.
 *
 * @remarks
 * The back and close controls both request closure.
 *
 * @param root0 - Header properties.
 *
 * @param root0.onClose - Detail close callback.
 *
 * @returns The detail view elements.
 *
 */
function DetailHeader({
  onClose,
}: {
  /**
   * Callback requesting detail closure.
   *
   * @remarks
   * The parent owns dialog visibility.
   *
   */
  readonly onClose: () => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <div className="detail-header">
      <IconButton
        label={t("envelopes:detail.back")}
        icon="arrow-left"
        onClick={onClose}
      />
      <span>{t("envelopes:detail.eyebrow")}</span>
      <IconButton
        label={t("envelopes:detail.close")}
        icon="x"
        onClick={onClose}
      />
    </div>
  );
}

/**
 * Renders the envelope recipient information.
 *
 * @remarks
 * The displayed name and initials come from the supplied envelope.
 *
 * @param root0 - Recipient section properties.
 *
 * @param root0.envelope - Envelope to display.
 *
 * @returns The detail view elements.
 *
 */
function RecipientSection({
  envelope,
}: {
  /**
   * Envelope displayed in the detail view.
   *
   * @remarks
   * Its recipient, status, and update information are shown.
   *
   */
  readonly envelope: Envelope;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <div className="detail-section">
      <h3>{t("envelopes:detail.participant")}</h3>
      <div className="recipient-row">
        <span className="person-avatar">{envelope.initials}</span>
        <div>
          <strong>{envelope.recipient}</strong>
          <small>{t("envelopes:detail.signatureParticipant")}</small>
        </div>
      </div>
    </div>
  );
}

/**
 * Renders an activity timeline entry.
 *
 * @remarks
 * The marker can be rendered with muted styling.
 *
 * @param root0 - Timeline entry properties.
 *
 * @param root0.isMuted - Whether the marker is muted.
 *
 * @param root0.title - Localized heading for the activity entry.
 *
 * @param root0.detail - Localized supporting description shown beneath the activity heading.
 *
 * @returns The detail view elements.
 *
 */
function TimelineEntry({
  isMuted = false,
  title,
  detail,
}: {
  /**
   * Whether the timeline marker is muted.
   *
   * @remarks
   * The default is false when omitted.
   *
   */
  readonly isMuted?: boolean;
  /**
   * Timeline entry title.
   *
   * @remarks
   * Displayed above the entry detail.
   *
   */
  readonly title: string;
  /**
   * Timeline entry detail.
   *
   * @remarks
   * Displayed below the title.
   *
   */
  readonly detail: string;
}) {
  return (
    <div className="detail-timeline">
      <span className={`timeline-dot ${isMuted ? "timeline-dot-muted" : ""}`} />
      <div>
        <strong>{title}</strong>
        <small>{detail}</small>
      </div>
    </div>
  );
}

/**
 * Renders demonstration activity for an envelope.
 *
 * @remarks
 * The first entry distinguishes completed envelopes from other statuses.
 *
 * @param root0 - Activity properties.
 *
 * @param root0.envelope - Envelope to display.
 *
 * @returns The detail view elements.
 *
 */
function EnvelopeActivity({
  envelope,
}: {
  /**
   * Envelope displayed in the detail view.
   *
   * @remarks
   * Its recipient, status, and update information are shown.
   *
   */
  readonly envelope: Envelope;
}) {
  const { t } = useNexSignVaultTranslation();
  const isComplete = envelope.status === EnvelopeDisplayStatuses.Completed;

  return (
    <div className="detail-section">
      <h3>{t("envelopes:detail.activity")}</h3>
      <TimelineEntry
        detail={`${envelope.updatedAt} · ${t("envelopes:detail.byWorkspaceMember")}`}
        title={t(
          isComplete
            ? "envelopes:detail.documentCompleted"
            : "envelopes:detail.envelopeUpdated",
        )}
      />
      <TimelineEntry
        detail={t("envelopes:detail.createdToday")}
        isMuted
        title={t("envelopes:detail.envelopeCreated")}
      />
    </div>
  );
}

/**
 * Renders the body of the envelope detail panel.
 *
 * @remarks
 * Includes recipient, activity, status, and a simulated-content disclaimer.
 *
 * @param root0 - Detail content properties.
 *
 * @param root0.envelope - Envelope to display.
 *
 * @param root0.onClose - Detail close callback.
 *
 * @returns The detail view elements.
 *
 */
function DetailContent({
  envelope,
  onClose,
}: {
  /**
   * Envelope displayed in the detail view.
   *
   * @remarks
   * Its recipient, status, and update information are shown.
   *
   */
  readonly envelope: Envelope;
  /**
   * Callback requesting detail closure.
   *
   * @remarks
   * The parent owns dialog visibility.
   *
   */
  readonly onClose: () => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <div className="detail-content">
      <span className="file-tile">
        <Icon name="file-signature" size={21} />
      </span>
      <p className="eyebrow">{envelope.id}</p>
      <h2 id="detail-title">{envelope.title}</h2>
      <StatusBadge status={envelope.status} />
      <RecipientSection envelope={envelope} />
      <EnvelopeActivity envelope={envelope} />
      <div className="simulated-callout">
        <Icon name="shield-check" size={16} />
        <span>{t("envelopes:detail.legalDisclaimer")}</span>
      </div>
      <Button className="button-full" onClick={onClose} variant="secondary">
        {t("envelopes:detail.closeDetails")}
      </Button>
    </div>
  );
}

/**
 * Renders a modal envelope detail panel.
 *
 * @remarks
 * Backdrop presses request closure only when the backdrop itself is targeted.
 *
 * @param root0 - Detail modal properties.
 *
 * @param root0.envelope - Envelope to display.
 *
 * @param root0.onClose - Detail close callback.
 *
 * @returns The detail view elements.
 *
 */
export function EnvelopeDetailModal({
  envelope,
  onClose,
}: {
  /**
   * Envelope displayed in the detail view.
   *
   * @remarks
   * Its recipient, status, and update information are shown.
   *
   */
  readonly envelope: Envelope;
  /**
   * Callback requesting detail closure.
   *
   * @remarks
   * The parent owns dialog visibility.
   *
   */
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  /**
   * Starts the visual exit without releasing the blocking dialog layer.
   *
   * @remarks
   * The parent removes the dialog after its presence transition completes.
   *
   * @returns The presence surface begins its exit transition.
   *
   */
  const requestClose = (): void => {
    setIsVisible(false);
  };

  useDialogFocus(dialogRef, requestClose);

  return (
    <MotionPresence
      accessibleWhileExiting
      blockInteractionsOnExit
      onExitComplete={onClose}
      preset="fade"
      visible={isVisible}
    >
      <div
        className="modal-backdrop detail-backdrop"
        onMouseDown={(event) => {
          const isBackdropClick = event.target === event.currentTarget;
          if (isBackdropClick) {
            requestClose();
          }
        }}
        role="presentation"
      >
        <section
          aria-labelledby="detail-title"
          aria-modal="true"
          className="detail-panel"
          ref={dialogRef}
          role="dialog"
          tabIndex={-1}
        >
          <DetailHeader onClose={requestClose} />
          <DetailContent envelope={envelope} onClose={requestClose} />
        </section>
      </div>
    </MotionPresence>
  );
}
