import { Button, PageHeader, SearchInput, Select } from "@nex-ui/react";
import { useRef } from "react";

import { TemplateCreateDialog } from "@/modules/templates/presentation/TemplateCreateDialog.js";
import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import { TemplateTable } from "@/modules/templates/presentation/TemplateTable.js";
import { ListingToolbar } from "@/shared/components/ListingToolbar.js";
import { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Inputs for the template collection view.
 *
 * @remarks
 * The page-level model provides query state, labels, and mutations.
 *
 */
interface TemplateCollectionProps {
  /**
   * Current template query, translated labels, and mutation actions.
   *
   * @remarks
   * These values are composed by the page-level model hook.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Resolves the localized result count once the collection has data.
 *
 * @remarks
 * Pending and failed collections omit the count so no false zero is shown.
 *
 * @param model - Current template page model and collection state.
 *
 * @returns Localized result count text, or undefined without collection data.
 *
 */
function getTemplateCountText(model: TemplatePageModel): string | undefined {
  const hasCollectionData = model.collection.hasData;
  if (!hasCollectionData) {
    return undefined;
  }
  return model.t("secondary:templates.resultCount", {
    count: model.collection.items.length,
  });
}

/**
 * Renders search controls, status filters, error feedback and the template table.
 *
 * @remarks
 * Collection rows, loading and empty states are owned by the table composition.
 *
 * @param props - The current template collection model.
 *
 * @returns Search controls and the matching collection table.
 *
 */
export function TemplateCollection(props: TemplateCollectionProps) {
  const { model } = props;
  const searchLabel = model.t("secondary:templates.search");
  const shouldShowError = model.collection.hasError;
  const isCountPending =
    model.collection.isPending && !model.collection.hasData;
  const isSearchPending =
    model.collection.hasData &&
    model.collection.isFetching &&
    model.search.trim().length > 0;
  const countText = getTemplateCountText(model);
  return (
    <>
      <ListingToolbar
        controls={
          <Select
            className="listing-toolbar-control"
            label={model.t("secondary:templates.statusFilter")}
            onValueChange={(nextValue) => {
              const hasSelectedStatus = nextValue !== "";
              if (hasSelectedStatus) model.setStatus(nextValue);
            }}
            options={model.statusOptions}
            value={model.status}
          />
        }
        count={countText}
        isCountPending={isCountPending}
        search={
          <SearchInput
            clearLabel={model.t("common:app.clearSearch")}
            isPending={isSearchPending}
            label={searchLabel}
            onValueChange={model.onSearch}
            pendingLabel={model.t("common:app.searching")}
            placeholder={searchLabel}
            value={model.search}
          />
        }
      />
      {shouldShowError ? (
        <div role="alert">{model.t("secondary:templates.error")}</div>
      ) : null}
      <TemplateTable model={model} />
    </>
  );
}

/**
 * Inputs for the template page heading and create dialog.
 *
 * @remarks
 * Creation state and translated strings come from the page model.
 *
 */
interface TemplatePageHeaderProps {
  /**
   * Current translated labels and creation state.
   *
   * @remarks
   * Form visibility and request feedback are owned by the page model.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Renders the page heading and its dedicated template creation dialog.
 *
 * @remarks
 * Create visibility and mutation feedback remain owned by the page model.
 *
 * @param props - The current template collection model.
 *
 * @returns The localized heading and creation dialog.
 *
 */
export function TemplatePageHeader(props: TemplatePageHeaderProps) {
  const { model } = props;
  const action = usePendingAction();
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const isPending = action.pending !== null;
  return (
    <>
      <PageHeader
        title={model.t("secondary:templates.title")}
        description={model.t("secondary:templates.description")}
        actions={
          <Button
            disabled={isPending}
            ref={createButtonRef}
            variant="primary"
            onClick={() => {
              model.setIsCreating(!model.isCreating);
            }}
          >
            {model.t("secondary:templates.primaryAction")}
          </Button>
        }
      />
      <TemplateCreateDialog
        action={action}
        model={model}
        returnFocusRef={createButtonRef}
      />
    </>
  );
}
