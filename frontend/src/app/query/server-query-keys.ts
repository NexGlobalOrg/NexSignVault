import { currentSessionQueryKey } from "@/app/query/session-query-keys.js";
import { contactQueryKeys } from "@/modules/contacts/application/index.js";
import { documentQueryKeys } from "@/modules/documents/application/index.js";
import { envelopeQueryKeys } from "@/modules/envelopes/application/index.js";
import { globalSearchQueryKeys } from "@/modules/global-search/application/index.js";
import { templateQueryKeys } from "@/modules/templates/application/index.js";

/**
 * Central registry of every server-managed resource query key root.
 *
 * @remarks
 * Feature modules own their workspace-scoped keys; the application shell keeps
 * this cross-module registry for coordinated invalidation policy.
 *
 */
export const serverQueryKeys = {
  contacts: contactQueryKeys,
  documents: documentQueryKeys,
  envelopes: envelopeQueryKeys,
  globalSearch: globalSearchQueryKeys,
  session: {
    current: currentSessionQueryKey,
  },
  templates: templateQueryKeys,
} as const;
