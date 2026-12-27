import type {
  NexSignVaultLanguage,
  NexSignVaultTranslationKey,
} from "@/i18n/resources.js";
import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";
import { formatNumber } from "@/shared/formatting/presentation-formatters.js";

import type { PaginationLabels } from "@nex-ui/react";

/**
 * Shared translation keys used by collection pagination labels.
 *
 * @remarks
 * Generic pagination copy lives in the common namespace so documents and
 * envelopes share identical summary and control wording.
 *
 */
const PAGINATION_LABEL_KEYS = {
  currentPage: "common:pagination.currentPage",
  firstPage: "common:pagination.firstPage",
  lastPage: "common:pagination.lastPage",
  nextPage: "common:pagination.nextPage",
  page: "common:pagination.page",
  pageSize: "common:pagination.pageSize",
  previousPage: "common:pagination.previousPage",
  range: "common:pagination.range",
} as const satisfies Readonly<Record<string, NexSignVaultTranslationKey>>;

/**
 * Entity-specific translation key for the pagination region name.
 *
 * @remarks
 * Navigation wording names the listed resource while all other labels stay
 * shared.
 *
 */
interface CollectionPaginationLabelKeys {
  /**
   * Translation key naming the entity's pagination navigation.
   *
   * @remarks
   * It is the only pagination label that remains feature-specific.
   *
   */
  readonly navigation: NexSignVaultTranslationKey;
}

/**
 * Builds localized Nex UI pagination labels with shared formatting rules.
 *
 * @remarks
 * Page numbers and visible ranges use locale-aware number formatting while
 * pluralization-dependent result copy remains in presentation components.
 *
 * @param t - Translator for localized pagination copy.
 *
 * @param language - Active NexSignVault locale.
 *
 * @param keys - Entity-specific navigation translation key.
 *
 * @returns Complete Nex UI pagination labels.
 *
 */
export function createCollectionPaginationLabels(
  t: NexSignVaultTranslate,
  language: NexSignVaultLanguage,
  keys: CollectionPaginationLabelKeys,
): PaginationLabels {
  return {
    currentPage: (pageNumber, pageCount) =>
      t(PAGINATION_LABEL_KEYS.currentPage, {
        page: formatNumber(pageNumber, language),
        total: formatNumber(pageCount, language),
      }),
    firstPage: t(PAGINATION_LABEL_KEYS.firstPage),
    lastPage: t(PAGINATION_LABEL_KEYS.lastPage),
    navigation: t(keys.navigation),
    nextPage: t(PAGINATION_LABEL_KEYS.nextPage),
    page: (pageNumber) =>
      t(PAGINATION_LABEL_KEYS.page, {
        page: formatNumber(pageNumber, language),
      }),
    pageSize: t(PAGINATION_LABEL_KEYS.pageSize),
    previousPage: t(PAGINATION_LABEL_KEYS.previousPage),
    range: (range) =>
      t(PAGINATION_LABEL_KEYS.range, {
        from: formatNumber(range.from, language),
        to: formatNumber(range.to, language),
        total: formatNumber(range.total, language),
      }),
  };
}
