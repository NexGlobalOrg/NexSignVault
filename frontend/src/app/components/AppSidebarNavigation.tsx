import { Icon, type IconName } from "@nex-ui/react";

import { appSectionTranslationKeys } from "@/app/navigation-translation-keys.js";
import { AppSections, sectionPaths, type Section } from "@/app/navigation.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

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
  { label: AppSections.Settings, icon: "settings" },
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
   * The matching navigation link receives active styling.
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
            <a
              aria-current={isActiveSection ? "page" : undefined}
              className={`nav-item ${isActiveSection ? "nav-item-active" : ""}`}
              href={sectionPaths[label]}
              key={label}
              onClick={(event) => {
                const shouldUseBrowserNavigation =
                  event.defaultPrevented ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey;
                if (shouldUseBrowserNavigation) {
                  return;
                }
                event.preventDefault();
                onNavigate(label);
              }}
            >
              <Icon name={icon} size={18} strokeWidth={1.8} />
              <span>{t(appSectionTranslationKeys[label])}</span>
              {shouldShowPendingCount && (
                <span className="nav-count">{pendingCount}</span>
              )}
            </a>
          );
        })}
      </nav>
    </>
  );
}

/**
 * Renders the implemented sidebar navigation.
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
    </div>
  );
}
