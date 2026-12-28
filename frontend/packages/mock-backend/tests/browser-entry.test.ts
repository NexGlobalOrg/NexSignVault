import { setupWorker } from "msw/browser";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { startMockBackend } from "@/browser.js";

/**
 * Isolated application ports used to verify mock-backend startup wiring.
 *
 * @remarks
 * Each dependency is replaced with a spy so startup order and arguments can
 * be asserted without opening a browser or touching persistence.
 *
 */
const mocks = vi.hoisted(() => {
  const stateStore = { kind: "state-store" };
  const repository = { initialize: vi.fn() };
  const controller = { kind: "controller" };
  const documentStore = { kind: "document-store" };
  const documentController = { kind: "document-controller" };
  const documentHandlers = [{ kind: "document-handler" }];
  const templateStore = { kind: "template-store" };
  const templateController = { kind: "template-controller" };
  const templateHandlers = [{ kind: "template-handler" }];
  const contactStore = { kind: "contact-store" };
  const contactController = { kind: "contact-controller" };
  const contactHandlers = [{ kind: "contact-handler" }];
  const sessionHandlers = [{ kind: "session-handler" }];
  const sessionStore = { kind: "session-store" };
  const sessionController = { kind: "session-controller" };
  const initializeDemoContactFixtures = vi.fn();
  const worker = {
    readyState: 0,
    start: vi.fn(),
    stop: vi.fn(),
    use: vi.fn(),
    restoreHandlers: vi.fn(),
    resetHandlers: vi.fn(),
    listHandlers: vi.fn(() => []),
    events: {
      on: vi.fn(),
      removeListener: vi.fn(),
      removeAllListeners: vi.fn(),
    },
  } satisfies ReturnType<typeof setupWorker>;
  const handlers = [{ kind: "handler" }];
  const fixtures = [{ kind: "fixture" }];
  const additiveFixtures = [{ kind: "additive-fixture" }];

  return {
    controller,
    documentStore,
    documentController,
    documentHandlers,
    templateStore,
    templateController,
    templateHandlers,
    contactStore,
    contactController,
    contactHandlers,
    sessionHandlers,
    sessionStore,
    sessionController,
    initializeDemoContactFixtures,
    createTemplateController: vi.fn(() => templateController),
    createTemplateHandlers: vi.fn(() => templateHandlers),
    DexieTemplateStore: vi.fn(function DexieTemplateStore() {
      return templateStore;
    }),
    createContactController: vi.fn(() => contactController),
    createContactHandlers: vi.fn(() => contactHandlers),
    createSessionHandlers: vi.fn(() => sessionHandlers),
    createSessionController: vi.fn(() => sessionController),
    DexieSessionPreferenceStore: vi.fn(function DexieSessionPreferenceStore() {
      return sessionStore;
    }),
    DexieContactStore: vi.fn(function DexieContactStore() {
      return contactStore;
    }),
    createDocumentController: vi.fn(() => documentController),
    createDocumentHandlers: vi.fn(() => documentHandlers),
    DexieDocumentStore: vi.fn(function DexieDocumentStore() {
      return documentStore;
    }),
    createEnvelopeController: vi.fn(() => controller),
    createEnvelopeHandlers: vi.fn(() => handlers),
    createEnvelopeRepository: vi.fn(() => repository),
    additionalDemoEnvelopeFixtures: additiveFixtures,
    demoEnvelopeFixtures: fixtures,
    DexieEnvelopeStateStore: vi.fn(function DexieEnvelopeStateStore() {
      return stateStore;
    }),
    handlers,
    mockEnvelopeConstants: { demoWorkspaceId: "demo-workspace" },
    repository,
    stateStore,
    worker,
  };
});

vi.mock("@/documents/adapters/persistence/dexie-document-store.js", () => ({
  DexieDocumentStore: mocks.DexieDocumentStore,
}));

vi.mock("@/documents/application/controllers/document-controller.js", () => ({
  createDocumentController: mocks.createDocumentController,
}));

vi.mock("@/documents/adapters/http/document-handlers.js", () => ({
  createDocumentHandlers: mocks.createDocumentHandlers,
}));

vi.mock("@/templates/adapters/persistence/dexie-template-store.js", () => ({
  DexieTemplateStore: mocks.DexieTemplateStore,
}));
vi.mock("@/templates/application/template-controller.js", () => ({
  createTemplateController: mocks.createTemplateController,
}));
vi.mock("@/templates/adapters/http/template-handlers.js", () => ({
  createTemplateHandlers: mocks.createTemplateHandlers,
}));
vi.mock("@/contacts/adapters/persistence/dexie-contact-store.js", () => ({
  DexieContactStore: mocks.DexieContactStore,
}));
vi.mock("@/contacts/data/initialize-demo-contact-fixtures.js", () => ({
  initializeDemoContactFixtures: mocks.initializeDemoContactFixtures,
}));
vi.mock("@/contacts/application/contact-controller.js", () => ({
  createContactController: mocks.createContactController,
}));
vi.mock("@/contacts/adapters/http/contact-handlers.js", () => ({
  createContactHandlers: mocks.createContactHandlers,
}));
vi.mock("@/session/adapters/http/session-handlers.js", () => ({
  createSessionHandlers: mocks.createSessionHandlers,
}));
vi.mock(
  "@/session/adapters/persistence/dexie-session-preference-store.js",
  () => ({
    DexieSessionPreferenceStore: mocks.DexieSessionPreferenceStore,
  }),
);
vi.mock("@/session/application/session-controller.js", () => ({
  createSessionController: mocks.createSessionController,
}));

vi.mock(
  "@/envelopes/adapters/persistence/dexie-envelope-state-store.js",
  () => ({
    DexieEnvelopeStateStore: mocks.DexieEnvelopeStateStore,
  }),
);

vi.mock("@/envelopes/adapters/persistence/envelope-repository.js", () => ({
  createEnvelopeRepository: mocks.createEnvelopeRepository,
}));

vi.mock("@/envelopes/application/controllers/envelope-controller.js", () => ({
  createEnvelopeController: mocks.createEnvelopeController,
}));

vi.mock("@/envelopes/adapters/http/envelope-handlers.js", () => ({
  createEnvelopeHandlers: mocks.createEnvelopeHandlers,
}));

vi.mock("@/envelopes/data/demo-envelope-fixtures.js", () => ({
  additionalDemoEnvelopeFixtures: mocks.additionalDemoEnvelopeFixtures,
  demoEnvelopeFixtures: mocks.demoEnvelopeFixtures,
}));

vi.mock("@/envelopes/domain/constants/mock-envelope-constants.js", () => ({
  mockEnvelopeConstants: mocks.mockEnvelopeConstants,
}));

describe("startMockBackend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.repository.initialize.mockResolvedValue(undefined);
    vi.mocked(setupWorker).mockReturnValue(mocks.worker);
    mocks.worker.start.mockResolvedValue(undefined);
    vi.stubGlobal("window", {
      localStorage: { kind: "local-storage" },
    });
  });

  it("initializes demo persistence before starting the configured worker", async () => {
    const latency = { enabled: true, maxMs: 4_000, minMs: 1_000 };
    await startMockBackend(latency);

    expect(mocks.DexieEnvelopeStateStore).toHaveBeenCalledWith(
      window.localStorage,
    );
    expect(mocks.createEnvelopeRepository).toHaveBeenCalledWith(
      mocks.stateStore,
    );
    expect(mocks.repository.initialize).toHaveBeenCalledWith(
      mocks.mockEnvelopeConstants.demoWorkspaceId,
      mocks.demoEnvelopeFixtures,
      mocks.additionalDemoEnvelopeFixtures,
    );
    expect(mocks.createEnvelopeController).toHaveBeenCalledWith(
      mocks.repository,
    );
    expect(mocks.createEnvelopeHandlers).toHaveBeenCalledWith(
      mocks.controller,
      latency,
    );
    expect(mocks.createDocumentController).toHaveBeenCalledWith(
      mocks.documentStore,
    );
    expect(mocks.createDocumentHandlers).toHaveBeenCalledWith(
      mocks.documentController,
      latency,
    );
    expect(mocks.createTemplateHandlers).toHaveBeenCalledWith(
      mocks.templateController,
      latency,
    );
    expect(mocks.createContactHandlers).toHaveBeenCalledWith(
      mocks.contactController,
      latency,
    );
    expect(mocks.createSessionController).toHaveBeenCalledWith(
      mocks.sessionStore,
    );
    expect(mocks.createSessionHandlers).toHaveBeenCalledWith(
      mocks.sessionController,
      latency,
    );
    expect(mocks.initializeDemoContactFixtures).toHaveBeenCalledWith(
      mocks.contactStore,
      mocks.mockEnvelopeConstants.demoWorkspaceId,
    );
    expect(setupWorker).toHaveBeenCalledWith(
      ...mocks.handlers,
      ...mocks.documentHandlers,
      ...mocks.templateHandlers,
      ...mocks.contactHandlers,
      ...mocks.sessionHandlers,
    );
    expect(mocks.worker.start).toHaveBeenCalledOnce();
  });
});
