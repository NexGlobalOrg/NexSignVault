import { Button, Icon, type IconName } from "@nex-ui/react";

import { appSectionTranslationKeys } from "@/app/navigation-translation-keys.js";
import { AppSections, type Section } from "@/app/navigation.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Translation key for actions that are not yet available.
 *
 * @remarks
 * Planned actions share this localized accessibility label.
 *
 */
const unavailableTranslationKey = "navigation:unavailable";

/**
 * Lists the primary navigation sections and icons.
 *
 * @remarks
 * The list order determines the order shown in the sidebar.
 *
 */
const primaryNavigation: {
  /**
   * Section represented by a navigation entry.
   *
   * @remarks
   * The section also selects its translated label.
   *
   */
  readonly label: Section;
  /**
   * Icon for a navigation entry.
   *
   * @remarks
   * Rendered beside the section label.
   *
   */
  readonly icon: IconName;
}[] = [
  { label: AppSections.Overview, icon: "layout-dashboard" },
  { label: AppSections.Envelopes, icon: "file-signature" },
  { label: AppSections.Documents, icon: "file-text" },
  { label: AppSections.Templates, icon: "folder-open" },
  { label: AppSections.Contacts, icon: "users" },
];

/**
 * Describes sidebar navigation state and callbacks.
 *
 * @remarks
 * The parent supplies the active section and action handlers.
 *
 */
interface SidebarNavigationProps {
  /**
   * Pending envelope count.
   *
   * @remarks
   * Shown beside envelopes when greater than zero.
   *
   */
  readonly pendingCount: number;
  /**
   * Currently selected section.
   *
   * @remarks
   * The matching navigation button receives active styling.
   *
   */
  readonly section: Section;
  /**
   * Callback requesting navigation.
   *
   * @remarks
   * Primary entries pass their section to this callback.
   *
   */
  readonly onNavigate: (section: Section) => void;
}

/**
 * Renders primary section navigation.
 *
 * @remarks
 * The current section is highlighted and pending envelopes may show a count.
 *
 * @param root0 - Navigation properties.
 *
 * @param root0.pendingCount - Pending envelope count.
 *
 * @param root0.section - Active section.
 *
 * @param root0.onNavigate - Section navigation callback.
 *
 * @returns The navigation elements.
 *
 */
function MainNavigation({
  pendingCount,
  section,
  onNavigate,
}: Pick<SidebarNavigationProps, "pendingCount" | "section" | "onNavigate">) {
  const { t } = useNexSignVaultTranslation();

  return (
    <>
      <span className="nav-caption">{t("navigation:workspace")}</span>
      <nav aria-label={t("navigation:primaryNav")} className="primary-nav">
        {primaryNavigation.map(({ label, icon }) => {
          const isActiveSection = section === label;
          const isEnvelopeSection = label === AppSections.Envelopes;
          const hasPendingItems = pendingCount > 0;
          const shouldShowPendingCount = isEnvelopeSection && hasPendingItems;
          return (
            <Button
              aria-current={isActiveSection ? "page" : undefined}
              className={`nav-item ${isActiveSection ? "nav-item-active" : ""}`}
              contentLayout="custom"
              key={label}
              onClick={() => {
                onNavigate(label);
              }}
              variant="ghost"
            >
              <Icon name={icon} size={17} strokeWidth={1.8} />
              <span>{t(appSectionTranslationKeys[label])}</span>
              {shouldShowPendingCount && (
                <span className="nav-count">{pendingCount}</span>
              )}
            </Button>
          );
        })}
      </nav>
    </>
  );
}

/**
 * Renders planned workflow actions in the sidebar.
 *
 * @remarks
 * The workflow and bulk-send destinations remain disabled until their
 * contracted behavior is implemented.
 *
 * @returns The workflow navigation group.
 *
 */
function PlannedAutomationNavigation() {
  const { t } = useNexSignVaultTranslation();
  const workflowLabel = t("navigation:workflow");
  const bulkSendLabel = t("navigation:bulkSend");
  const unavailableLabel = t(unavailableTranslationKey);

  return (
    <>
      <span className="nav-caption nav-caption-spaced">
        {t("navigation:automation")}
      </span>
      <nav aria-label={t("navigation:automationNav")} className="primary-nav">
        <Button
          aria-label={`${workflowLabel} — ${unavailableLabel}`}
          className="nav-item planned-item"
          contentLayout="custom"
          disabled
          variant="ghost"
        >
          <Icon name="workflow" size={17} strokeWidth={1.8} />
          <span>{workflowLabel}</span>
          <span className="planned-label">{t("navigation:comingSoon")}</span>
        </Button>
        <Button
          aria-label={`${bulkSendLabel} — ${unavailableLabel}`}
          className="nav-item planned-item"
          contentLayout="custom"
          disabled
          variant="ghost"
        >
          <Icon name="mail" size={17} strokeWidth={1.8} />
          <span>{bulkSendLabel}</span>
        </Button>
      </nav>
    </>
  );
}

/**
 * Renders the planned settings action in the sidebar.
 *
 * @remarks
 * The settings destination remains disabled until its contracted workflows
 * are implemented.
 *
 * @returns The settings navigation group.
 *
 */
function PlannedManagementNavigation() {
  const { t } = useNexSignVaultTranslation();
  const settingsLabel = t("navigation:settings");
  const unavailableLabel = t(unavailableTranslationKey);

  return (
    <>
      <span className="nav-caption nav-caption-spaced">
        {t("navigation:manage")}
      </span>
      <nav aria-label={t("navigation:settingsNav")} className="primary-nav">
        <Button
          aria-label={`${settingsLabel} — ${unavailableLabel}`}
          className="nav-item planned-item"
          contentLayout="custom"
          disabled
          variant="ghost"
        >
          <Icon name="settings" size={17} strokeWidth={1.8} />
          <span>{settingsLabel}</span>
        </Button>
      </nav>
    </>
  );
}

/**
 * Renders the sidebar's planned navigation groups.
 *
 * @remarks
 * Planned destinations remain explicitly disabled until implemented.
 *
 * @returns The planned workflow and settings groups.
 *
 */
function PlannedNavigation() {
  return (
    <>
      <PlannedAutomationNavigation />
      <PlannedManagementNavigation />
    </>
  );
}

/**
 * Renders primary and planned sidebar navigation.
 *
 * @remarks
 * The supplied callbacks are passed to the corresponding navigation groups.
 *
 * @param props - Sidebar navigation state and callbacks.
 *
 * @returns The navigation elements.
 *
 */
export function AppSidebarNavigation(props: SidebarNavigationProps) {
  return (
    <div className="sidebar-content">
      <MainNavigation
        onNavigate={props.onNavigate}
        pendingCount={props.pendingCount}
        section={props.section}
      />
      <PlannedNavigation />
    </div>
  );
}
