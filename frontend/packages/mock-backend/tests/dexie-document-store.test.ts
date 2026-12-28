import "fake-indexeddb/auto";

import { Blob as NodeBlob } from "node:buffer";
import { randomUUID } from "node:crypto";

import Dexie from "dexie";
import { afterEach, expect, it, vi } from "vitest";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { DexieDocumentStore } from "@/documents/adapters/persistence/dexie-document-store.js";
import { DocumentPersistenceError } from "@/documents/application/errors/document-persistence-error.js";
import { createDocumentUseCases } from "@/documents/application/use-cases/document-use-cases.js";

/**
 * Workspace used as the owner of the persisted PDF fixture.
 *
 * @remarks
 * A different workspace is used to assert compound-key isolation.
 *
 */
const WORKSPACE = "workspace-a";
/**
 * Stable document ID used in both the metadata and the database key.
 *
 * @remarks
 * A UUID-shaped value satisfies the shared document metadata schema.
 *
 */
const DOCUMENT_ID = "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Binary content retained without alteration by the storage adapter.
 *
 * @remarks
 * This short fixture exercises persistence, not complete PDF parsing.
 *
 */
const PDF_BYTES = "%PDF-1.7\n%%EOF";
/**
 * Media type assigned to stored PDF content.
 *
 * @remarks
 * Metadata and Blob types must agree at the persistence boundary.
 *
 */
const PDF_MEDIA_TYPE = "application/pdf";
/**
 * A workspace that does not own the original document.
 *
 * @remarks
 * Reads under this key must not reveal the first workspace's content.
 *
 */
const OTHER_WORKSPACE = "workspace-b";

/**
 * Identifier returned for a newly duplicated document.
 *
 * @remarks
 * It differs from the original compound key.
 *
 */
const COPY_ID = "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7";

/**
 * Creation time used by the source document fixture.
 *
 * @remarks
 * The copied record receives a distinct timestamp.
 *
 */
const CREATED_AT = "2025-01-08T10:00:00.000Z";
/**
 * Prefix used for isolated IndexedDB database names in storage tests.
 *
 * @remarks
 * Random suffixes keep concurrent test cases independent.
 *
 */
const DATABASE_NAME_PREFIX = "document-store-";
/**
 * Filename reused by persisted-record cases.
 *
 * @remarks
 * The shared value keeps metadata fixtures consistent.
 *
 */
const AGREEMENT_DOCUMENT_NAME = "agreement.pdf";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("retains original bytes across connections and isolates workspace keys", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  const name = `${DATABASE_NAME_PREFIX}${randomUUID()}`;
  const content = new Blob([PDF_BYTES], { type: PDF_MEDIA_TYPE });
  const metadata: DocumentMetadata = {
    id: DOCUMENT_ID,
    name: AGREEMENT_DOCUMENT_NAME,
    contentType: PDF_MEDIA_TYPE,
    size: content.size,
    createdAt: CREATED_AT,
  };
  const renamedName = "renamed.pdf";
  const writer = new DexieDocumentStore(name);
  let reader: DexieDocumentStore | undefined;
  try {
    await writer.save(WORKSPACE, { metadata, content });
    await expect(
      writer.save(WORKSPACE, { metadata, content }),
    ).rejects.toBeInstanceOf(DocumentPersistenceError);
    writer.close();
    reader = new DexieDocumentStore(name);
    const stored = await reader.read(WORKSPACE, DOCUMENT_ID);
    expect(stored?.metadata).toEqual(metadata);
    expect(await stored?.content.text()).toBe(PDF_BYTES);
    await expect(reader.list(WORKSPACE)).resolves.toHaveLength(1);
    await expect(reader.list(OTHER_WORKSPACE)).resolves.toEqual([]);
    await expect(reader.read(OTHER_WORKSPACE, DOCUMENT_ID)).resolves.toBeNull();
    await expect(
      reader.rename(OTHER_WORKSPACE, DOCUMENT_ID, "other.pdf"),
    ).resolves.toBeNull();
    const operations = createDocumentUseCases(reader);
    await expect(
      operations.rename(WORKSPACE, DOCUMENT_ID, renamedName),
    ).resolves.toEqual({
      ...metadata,
      name: renamedName,
    });
    const renamed = await operations.read(WORKSPACE, DOCUMENT_ID);
    expect(await renamed?.content.text()).toBe(PDF_BYTES);
    await expect(
      reader.rename(WORKSPACE, DOCUMENT_ID, "  "),
    ).rejects.toBeInstanceOf(DocumentPersistenceError);
    reader.close();
    const reopened = new DexieDocumentStore(name);
    try {
      await expect(
        reopened.read(WORKSPACE, DOCUMENT_ID),
      ).resolves.toMatchObject({
        metadata: { ...metadata, name: renamedName },
      });
    } finally {
      reopened.close();
    }
  } finally {
    writer.close();
    reader?.close();
    await Dexie.delete(name);
  }
});

it("rejects malformed persisted records instead of dropping them", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  const name = `${DATABASE_NAME_PREFIX}${randomUUID()}`;
  const database = new Dexie(name);
  database.version(1).stores({ documents: "&[workspaceId+id],workspaceId" });
  await database.table("documents").add({
    workspaceId: WORKSPACE,
    id: DOCUMENT_ID,
    metadata: {},
    content: new Blob(["%PDF-"], { type: PDF_MEDIA_TYPE }),
  });
  database.close();
  const store = new DexieDocumentStore(name);
  try {
    await expect(store.list(WORKSPACE)).rejects.toBeInstanceOf(
      DocumentPersistenceError,
    );
    await expect(store.read(WORKSPACE, DOCUMENT_ID)).rejects.toBeInstanceOf(
      DocumentPersistenceError,
    );
    await expect(
      store.rename(WORKSPACE, DOCUMENT_ID, "safe.pdf"),
    ).rejects.toBeInstanceOf(DocumentPersistenceError);
  } finally {
    store.close();
    await Dexie.delete(name);
  }
});

it("persists an independent scoped copy with unchanged original bytes", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  const database = `${DATABASE_NAME_PREFIX}${randomUUID()}`;
  const content = new Blob([PDF_BYTES], { type: PDF_MEDIA_TYPE });
  const metadata: DocumentMetadata = {
    id: DOCUMENT_ID,
    name: "source.pdf",
    contentType: PDF_MEDIA_TYPE,
    size: content.size,
    createdAt: CREATED_AT,
  };
  const store = new DexieDocumentStore(database);
  const copiedAt = "2025-02-01T10:00:00.000Z";
  const operations = createDocumentUseCases(
    store,
    () => COPY_ID,
    () => new Date(copiedAt),
  );
  try {
    await store.save(WORKSPACE, { metadata, content });
    await expect(
      operations.duplicate(OTHER_WORKSPACE, DOCUMENT_ID),
    ).resolves.toBeNull();
    const copy = await operations.duplicate(WORKSPACE, DOCUMENT_ID);
    expect(copy).toEqual({
      ...metadata,
      id: COPY_ID,
      createdAt: copiedAt,
    });
    const storedCopy = await store.read(WORKSPACE, COPY_ID);
    expect(await storedCopy?.content.text()).toBe(PDF_BYTES);
    await store.rename(WORKSPACE, COPY_ID, "copy.pdf");
    await expect(store.read(WORKSPACE, DOCUMENT_ID)).resolves.toMatchObject({
      metadata,
    });
    await expect(
      operations.duplicate(WORKSPACE, DOCUMENT_ID),
    ).rejects.toBeInstanceOf(DocumentPersistenceError);
    store.close();
    const reopened = new DexieDocumentStore(database);
    try {
      await expect(reopened.read(WORKSPACE, COPY_ID)).resolves.toMatchObject({
        metadata: {
          ...metadata,
          id: COPY_ID,
          name: "copy.pdf",
          createdAt: copiedAt,
        },
      });
    } finally {
      reopened.close();
    }
  } finally {
    store.close();
    await Dexie.delete(database);
  }
});

it("removes document bytes only from the selected workspace", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  const database = `${DATABASE_NAME_PREFIX}${randomUUID()}`;
  const content = new Blob([PDF_BYTES], { type: PDF_MEDIA_TYPE });
  const metadata: DocumentMetadata = {
    id: DOCUMENT_ID,
    name: AGREEMENT_DOCUMENT_NAME,
    contentType: PDF_MEDIA_TYPE,
    size: content.size,
    createdAt: CREATED_AT,
  };
  const store = new DexieDocumentStore(database);
  try {
    await store.save(WORKSPACE, { metadata, content });
    await expect(store.remove(OTHER_WORKSPACE, DOCUMENT_ID)).resolves.toBe(
      false,
    );
    await expect(store.read(WORKSPACE, DOCUMENT_ID)).resolves.toMatchObject({
      metadata,
    });
    await expect(store.remove(WORKSPACE, DOCUMENT_ID)).resolves.toBe(true);
    await expect(store.read(WORKSPACE, DOCUMENT_ID)).resolves.toBeNull();
    await expect(store.list(WORKSPACE)).resolves.toEqual([]);
    await expect(store.remove(WORKSPACE, DOCUMENT_ID)).resolves.toBe(false);
  } finally {
    store.close();
    await Dexie.delete(database);
  }
});
