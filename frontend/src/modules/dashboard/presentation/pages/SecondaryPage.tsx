import {
  Button,
  Card,
  EmptyState,
  Icon,
  IconButton,
  PageHeader,
  TextInput,
  type IconName,
} from "@nex-ui/react";

import { AppSections, type SecondarySection } from "@/app/navigation.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { NexSignVaultTranslationKey } from "@/i18n/use-nexsignvault-translation.js";
import {
  secondaryPageContent,
  secondaryPageSimulationMessageKeys,
  type SecondaryPageEntry,
} from "@/modules/dashboard/data/secondary-page-content.js";
import { PageFooter } from "@/shared/components/PageFooter.js";

/**
 * Maps secondary sections to display icons..
 *
 * @remarks
 * The selected icon is used for each row in the section.
 *
 */
const sectionIcons: Record<SecondarySection, IconName> = {
  [AppSections.Documents]: "file-text",
  [AppSections.Templates]: "folder-open",
  [AppSections.Contacts]: "users",
};

/**
 * Maps secondary sections to toolbar translation keys..
 *
 * @remarks
 * Each section supplies a plural label and search label.
 *
 */
const secondarySectionKeys: Record<
  SecondarySection,
  {
    /**
     * Translation key for the plural section name.
     *
     * @remarks
     * Shown beside the result count.
     *
     */
    readonly plural: NexSignVaultTranslationKey;
    /**
     * Translation key for the section search label.
     *
     * @remarks
     * The toolbar resolves it for the search input.
     *
     */
    readonly search: NexSignVaultTranslationKey;
  }
> = {
  [AppSections.Documents]: {
    plural: "secondary:documents.plural",
    search: "secondary:documents.search",
  },
  [AppSections.Templates]: {
    plural: "secondary:templates.plural",
    search: "secondary:templates.search",
  },
  [AppSections.Contacts]: {
    plural: "secondary:contacts.plural",
    search: "secondary:contacts.search",
  },
};

/**
 * Describes secondary page state and callbacks..
 *
 * @remarks
 * The parent supplies section selection, search state, and actions.
 *
 */
interface SecondaryPageProps {
  /**
   * Secondary section being displayed.
   *
   * @remarks
   * Determines the page content and labels.
   *
   */
  readonly section: SecondarySection;
  /**
   * Callback returning to the overview.
   *
   * @remarks
   * The planned-feature card invokes this callback.
   *
   */
  readonly onBack: () => void;
  /**
   * Current search query.
   *
   * @remarks
   * The parent owns and updates this text.
   *
   */
  readonly search: string;
  /**
   * Callback updating the search query.
   *
   * @remarks
   * The search control passes its current text.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Callback displaying a toast.
   *
   * @remarks
   * Simulated actions pass their message to this callback.
   *
   */
  readonly onToast: (message: string) => void;
}

/**
 * Renders a secondary section heading and primary action.
 *
 * @remarks
 * Text is resolved from the supplied section content.
 *
 * @param root0 - Heading properties.
 *
 * @param root0.content - Section content.
 *
 * @param root0.onPrimaryAction - Primary action callback.
 *
 * @returns The rendered page elements.
 *
 */
function SecondaryPageHeader({
  content,
  onPrimaryAction,
}: {
  /**
   * Section content and translation keys.
   *
   * @remarks
   * The heading resolves its text from this content.
   *
   */
  readonly content: (typeof secondaryPageContent)[SecondarySection];
  /**
   * Callback for the primary action.
   *
   * @remarks
   * The heading button invokes this callback.
   *
   */
  readonly onPrimaryAction: () => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <PageHeader
      actions={
        <Button onClick={onPrimaryAction} variant="primary">
          <Icon name="plus" size={17} /> {t(content.primaryActionKey)}
        </Button>
      }
      className="page-heading"
      description={t(content.descriptionKey)}
      eyebrow={t(content.eyebrowKey)}
      title={t(content.titleKey)}
    />
  );
}

/**
 * Renders a selectable secondary-page entry.
 *
 * @remarks
 * The row translates its title, metadata, and status.
 *
 * @param root0 - Row properties.
 *
 * @param root0.entry - Entry to display.
 *
 * @param root0.icon - Entry icon.
 *
 * @param root0.onOpen - Entry activation callback.
 *
 * @returns The rendered page elements.
 *
 */
function SecondaryRow({
  entry,
  icon,
  onOpen,
}: {
  /**
   * Secondary-page entry to display.
   *
   * @remarks
   * Its keys provide title, metadata, and status text.
   *
   */
  readonly entry: SecondaryPageEntry;
  /**
   * Icon component for entries.
   *
   * @remarks
   * Rendered beside the entry text.
   *
   */
  readonly icon: IconName;
  /**
   * Callback invoked when an entry is activated.
   *
   * @remarks
   * The parent supplies the action for each row.
   *
   */
  readonly onOpen: () => void;
}) {
  const { t } = useNexSignVaultTranslation();
  return (
    <Button
      className="secondary-row"
      contentLayout="custom"
      onClick={onOpen}
      variant="ghost"
    >
      <span className="file-tile">
        <Icon name={icon} size={18} />
      </span>
      <span className="secondary-row-copy">
        <strong>{t(entry.titleKey)}</strong>
        <small>{t(entry.metaKey)}</small>
      </span>
      <span className="secondary-row-status">{t(entry.statusKey)}</span>
      <Icon name="chevron-right" size={16} />
    </Button>
  );
}

/**
 * Renders secondary entries or an empty state.
 *
 * @remarks
 * Each row uses the same icon and activation callback.
 *
 * @param root0 - List properties.
 *
 * @param root0.entries - Entries to display.
 *
 * @param root0.icon - Entry icon.
 *
 * @param root0.onOpen - Entry activation callback.
 *
 * @returns The rendered page elements.
 *
 */
function SecondaryList({
  entries,
  icon,
  onOpen,
}: {
  /**
   * Entries to display.
   *
   * @remarks
   * The list renders an empty state when this collection is empty.
   *
   */
  readonly entries: readonly SecondaryPageEntry[];
  /**
   * Icon component for entries.
   *
   * @remarks
   * Rendered beside the entry text.
   *
   */
  readonly icon: IconName;
  /**
   * Callback invoked when an entry is activated.
   *
   * @remarks
   * The parent supplies the action for each row.
   *
   */
  readonly onOpen: () => void;
}) {
  const { t } = useNexSignVaultTranslation();
  const hasEntries = entries.length > 0;

  return (
    <div className="secondary-list">
      {hasEntries ? (
        entries.map((entry) => (
          <SecondaryRow
            entry={entry}
            icon={icon}
            key={entry.titleKey}
            onOpen={onOpen}
          />
        ))
      ) : (
        <EmptyState
          title={t("secondary:emptyTitle")}
          detail={t("secondary:emptyDescription")}
        />
      )}
    </div>
  );
}

/**
 * Renders the result count and search input.
 *
 * @remarks
 * The clear button resets a nonempty search query.
 *
 * @param root0 - Toolbar properties.
 *
 * @param root0.count - Matching entry count.
 *
 * @param root0.section - Current secondary section.
 *
 * @param root0.search - Current query.
 *
 * @param root0.onSearch - Search change callback.
 *
 * @returns The rendered page elements.
 *
 */
function SecondaryToolbar({
  count,
  section,
  search,
  onSearch,
}: {
  /**
   * Number of matching entries.
   *
   * @remarks
   * The toolbar displays this count.
   *
   */
  readonly count: number;
  /**
   * Secondary section being displayed.
   *
   * @remarks
   * Determines the page content and labels.
   *
   */
  readonly section: SecondarySection;
  /**
   * Current search query.
   *
   * @remarks
   * The parent owns and updates this text.
   *
   */
  readonly search: string;
  /**
   * Callback updating the search query.
   *
   * @remarks
   * The search control passes its current text.
   *
   */
  readonly onSearch: (value: string) => void;
}) {
  const { t } = useNexSignVaultTranslation();
  const hasSearchQuery = search.length > 0;
  const sectionName = t(secondarySectionKeys[section].plural);
  const searchLabel = t(secondarySectionKeys[section].search);

  return (
    <div className="secondary-toolbar">
      <span>
        <strong>{count}</strong> {sectionName}
      </span>
      <div className="list-search">
        <Icon aria-hidden="true" name="search" size={15} />
        <TextInput
          aria-label={searchLabel}
          onChange={(event) => {
            onSearch(event.target.value);
          }}
          placeholder={searchLabel}
          value={search}
        />
        {hasSearchQuery && (
          <IconButton
            label={t("common:app.clearSearch")}
            className="search-clear"
            icon="x"
            onClick={() => {
              onSearch("");
            }}
            size="sm"
          />
        )}
      </div>
    </div>
  );
}

/**
 * Filters and renders secondary-page entries.
 *
 * @remarks
 * Matching uses localized title and metadata text with locale-aware lowercase comparison.
 *
 * @param root0 - List panel properties.
 *
 * @param root0.entries - Entries to filter.
 *
 * @param root0.icon - Entry icon.
 *
 * @param root0.section - Current secondary section.
 *
 * @param root0.search - Current query.
 *
 * @param root0.onSearch - Search change callback.
 *
 * @param root0.onOpen - Entry activation callback.
 *
 * @returns The rendered page elements.
 *
 */
function SecondaryListPanel({
  entries,
  icon,
  section,
  search,
  onSearch,
  onOpen,
}: {
  /**
   * Entries to display.
   *
   * @remarks
   * The list renders an empty state when this collection is empty.
   *
   */
  readonly entries: readonly SecondaryPageEntry[];
  /**
   * Icon component for entries.
   *
   * @remarks
   * Rendered beside the entry text.
   *
   */
  readonly icon: IconName;
  /**
   * Secondary section being displayed.
   *
   * @remarks
   * Determines the page content and labels.
   *
   */
  readonly section: SecondarySection;
  /**
   * Current search query.
   *
   * @remarks
   * The parent owns and updates this text.
   *
   */
  readonly search: string;
  /**
   * Callback updating the search query.
   *
   * @remarks
   * The search control passes its current text.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Callback invoked when an entry is activated.
   *
   * @remarks
   * The parent supplies the action for each row.
   *
   */
  readonly onOpen: () => void;
}) {
  const { t, language } = useNexSignVaultTranslation();
  const query = search.trim().toLocaleLowerCase(language);
  const filteredEntries = entries.filter((entry) =>
    `${t(entry.titleKey)} ${t(entry.metaKey)}`
      .toLocaleLowerCase(language)
      .includes(query),
  );

  return (
    <section className="panel secondary-list-panel">
      <SecondaryToolbar
        count={filteredEntries.length}
        onSearch={onSearch}
        search={search}
        section={section}
      />
      <SecondaryList entries={filteredEntries} icon={icon} onOpen={onOpen} />
    </section>
  );
}

/**
 * Renders the planned-feature notice and back action.
 *
 * @remarks
 * The button invokes the supplied return callback.
 *
 * @param root0 - Card properties.
 *
 * @param root0.onBack - Return callback.
 *
 * @returns The rendered page elements.
 *
 */
function PlannedFeatureCard({
  onBack,
}: {
  /**
   * Callback returning to the overview.
   *
   * @remarks
   * The planned-feature card invokes this callback.
   *
   */
  readonly onBack: () => void;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <Card className="planned-feature-card">
      <span className="planned-feature-icon">
        <Icon name="activity" size={17} />
      </span>
      <span>
        <strong>{t("secondary:featureTitle")}</strong>
        <small>{t("secondary:featureDescription")}</small>
      </span>
      <Button
        className="subtle-link"
        contentLayout="custom"
        onClick={onBack}
        variant="ghost"
      >
        {t("secondary:backToOverview")} <Icon name="arrow-right" size={14} />
      </Button>
    </Card>
  );
}

/**
 * Renders a searchable secondary section.
 *
 * @remarks
 * Primary and row actions display a section-specific simulation message.
 *
 * @param root0 - Secondary page properties.
 *
 * @param root0.section - Section to display.
 *
 * @param root0.onBack - Return callback.
 *
 * @param root0.search - Current query.
 *
 * @param root0.onSearch - Search change callback.
 *
 * @param root0.onToast - Toast callback.
 *
 * @returns The rendered page elements.
 *
 */
export function SecondaryPage({
  section,
  onBack,
  search,
  onSearch,
  onToast,
}: SecondaryPageProps) {
  const { t } = useNexSignVaultTranslation();
  const content = secondaryPageContent[section];
  const icon = sectionIcons[section];
  /**
   * Displays the section simulation message.
   *
   * @remarks
   * Both the primary action and entry activation invoke this handler.
   *
   * @returns Nothing; the toast callback is invoked.
   *
   */
  function handlePrimaryAction() {
    onToast(t(secondaryPageSimulationMessageKeys[section]));
  }

  return (
    <div className="page-content listing-page">
      <SecondaryPageHeader
        content={content}
        onPrimaryAction={handlePrimaryAction}
      />
      <SecondaryListPanel
        entries={content.entries}
        icon={icon}
        onOpen={handlePrimaryAction}
        onSearch={onSearch}
        search={search}
        section={section}
      />
      <PlannedFeatureCard onBack={onBack} />
      <PageFooter detailKey="secondary:footer" />
    </div>
  );
}
