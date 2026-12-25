import { setupWorker } from "msw/browser";

import { createContactHandlers } from "@/contacts/adapters/http/contact-handlers.js";
import { DexieContactStore } from "@/contacts/adapters/persistence/dexie-contact-store.js";
import { createContactController } from "@/contacts/application/contact-controller.js";
import { initializeDemoContactFixtures } from "@/contacts/data/initialize-demo-contact-fixtures.js";
import { createDocumentHandlers } from "@/documents/adapters/http/document-handlers.js";
import { DexieDocumentStore } from "@/documents/adapters/persistence/dexie-document-store.js";
import { createDocumentController } from "@/documents/application/controllers/document-controller.js";
import { createEnvelopeHandlers } from "@/envelopes/adapters/http/envelope-handlers.js";
import type { MockLatencyOptions } from "@/envelopes/adapters/http/mock-request-latency.js";
import { DexieEnvelopeStateStore } from "@/envelopes/adapters/persistence/dexie-envelope-state-store.js";
import { createEnvelopeRepository } from "@/envelopes/adapters/persistence/envelope-repository.js";
import { createEnvelopeController } from "@/envelopes/application/controllers/envelope-controller.js";
import {
  additionalDemoEnvelopeFixtures,
  demoEnvelopeFixtures,
} from "@/envelopes/data/demo-envelope-fixtures.js";
import { mockEnvelopeConstants } from "@/envelopes/domain/constants/mock-envelope-constants.js";
import { createSessionHandlers } from "@/session/adapters/http/session-handlers.js";
import { DexieSessionPreferenceStore } from "@/session/adapters/persistence/dexie-session-preference-store.js";
import { createSessionController } from "@/session/application/session-controller.js";
import { createTemplateHandlers } from "@/templates/adapters/http/template-handlers.js";
import { DexieTemplateStore } from "@/templates/adapters/persistence/dexie-template-store.js";
import { createTemplateController } from "@/templates/application/template-controller.js";

/**
 * Starts the mock API after initializing durable demo workspace data.
 *
 * @remarks
 * The browser worker and IndexedDB persistence are composed only by
 * development and explicit demonstration entry points.
 *
 * @param latency - App-validated delay bounds for mock HTTP responses.
 *
 * @returns A promise that resolves after the service worker is active.
 *
 */
export async function startMockBackend(
  latency: MockLatencyOptions,
): Promise<void> {
  const stateStore = new DexieEnvelopeStateStore(window.localStorage);
  const repository = createEnvelopeRepository(stateStore);
  await repository.initialize(
    mockEnvelopeConstants.demoWorkspaceId,
    demoEnvelopeFixtures,
    additionalDemoEnvelopeFixtures,
  );
  const controller = createEnvelopeController(repository);
  const documentController = createDocumentController(new DexieDocumentStore());
  const templateController = createTemplateController(new DexieTemplateStore());
  const contactStore = new DexieContactStore();
  await initializeDemoContactFixtures(
    contactStore,
    mockEnvelopeConstants.demoWorkspaceId,
  );
  const contactController = createContactController(contactStore);
  const sessionController = createSessionController(
    new DexieSessionPreferenceStore(),
  );
  const worker = setupWorker(
    ...createEnvelopeHandlers(controller, latency),
    ...createDocumentHandlers(documentController, latency),
    ...createTemplateHandlers(templateController, latency),
    ...createContactHandlers(contactController, latency),
    ...createSessionHandlers(sessionController, latency),
  );
  await worker.start();
}

export type { MockLatencyOptions } from "@/envelopes/adapters/http/mock-request-latency.js";
