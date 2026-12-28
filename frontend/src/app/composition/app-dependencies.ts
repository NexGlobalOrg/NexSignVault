import { sessionApi } from "@/app/adapters/http/session-api.js";
import type { AppDependencies } from "@/app/contracts/app-dependencies.js";
import { contactApi } from "@/modules/contacts/adapters/http/contact-api.js";
import { documentApi } from "@/modules/documents/adapters/http/document-api.js";
import {
  cancelEnvelope,
  createEnvelope,
  sendEnvelope,
} from "@/modules/envelopes/adapters/http/envelope-api.js";
import { listEnvelopes } from "@/modules/envelopes/adapters/http/envelope-list-api.js";
import { searchGlobalEnvelopes } from "@/modules/global-search/adapters/http/global-search-api.js";
import { templateApi } from "@/modules/templates/adapters/http/template-api.js";

/**
 * Binds application capabilities to the configured HTTP adapters.
 *
 * @remarks
 * The application state consumes these ports without importing infrastructure.
 *
 */
export const appDependencies: AppDependencies = {
  cancelEnvelope,
  createEnvelope,
  getCurrentSession: sessionApi.getCurrentSession,
  updateSessionPreferences: sessionApi.updatePreferences,
  listEnvelopes,
  listContacts: contactApi.list,
  searchGlobal: searchGlobalEnvelopes,
  sendEnvelope,
};

/**
 * Workspace document port bound to the configured HTTP adapter.
 *
 * @remarks
 * Presentation receives this boundary without importing infrastructure.
 *
 */
export const documentDependencies = documentApi;

/**
 * Workspace template port bound to the canonical HTTP adapter.
 *
 * @remarks
 * Template components receive this port instead of accessing transport code.
 *
 */
export const templateDependencies = templateApi;

/**
 * Workspace contact port bound to the canonical HTTP adapter.
 *
 * @remarks
 * Contact components receive this port instead of accessing transport code.
 *
 */
export const contactDependencies = contactApi;
