import { describe, expect, it } from "vitest";

import type { Contact } from "@nexsignvault/validation/contacts";

import { demoContactFixtures } from "@/contacts/data/demo-contact-fixtures.js";
import { initializeDemoContactFixtures } from "@/contacts/data/initialize-demo-contact-fixtures.js";
import { createWorkspaceResourceStore } from "@/testing/workspace-resource-store.js";

/**
 * Stable test workspace used to inspect contact seed behavior.
 *
 * @remarks The fixture store keeps workspace data isolated by identifier.
 *
 */
const testWorkspaceId = "demo-workspace";
/**
 * Timestamp used by the in-memory contact store during tests.
 *
 * @remarks Contact seed timestamps remain part of the seeded records.
 *
 */
const testUpdatedAt = "2026-12-24T12:00:00.000Z";
/**
 * Contact name that must remain unchanged after fixture initialization.
 *
 * @remarks The seed process must never overwrite user-owned contact edits.
 *
 */
const userEditedContactName = "Customer-managed contact";

describe("demo contact fixtures", () => {
  it("adds missing showcase contacts without overwriting existing records", async () => {
    const store = createWorkspaceResourceStore<Contact>(testUpdatedAt);
    const seedContact = demoContactFixtures[0];

    if (seedContact === undefined) {
      throw new Error("The contact fixture list must contain a first record.");
    }

    const existingContact = {
      ...seedContact,
      name: userEditedContactName,
    };

    await store.create(testWorkspaceId, existingContact);
    await initializeDemoContactFixtures(store, testWorkspaceId);
    await initializeDemoContactFixtures(store, testWorkspaceId);

    const contacts = await store.list(testWorkspaceId);
    const retainedContact = contacts.find(
      (contact) => contact.id === existingContact.id,
    );

    expect(contacts).toHaveLength(demoContactFixtures.length);
    expect(retainedContact?.name).toBe(userEditedContactName);
  });

  it("seeds each workspace independently", async () => {
    const store = createWorkspaceResourceStore<Contact>(testUpdatedAt);
    const otherWorkspaceId = "another-workspace";

    await initializeDemoContactFixtures(store, testWorkspaceId);
    expect(await store.list(otherWorkspaceId)).toHaveLength(0);
    await initializeDemoContactFixtures(store, otherWorkspaceId);

    const primaryContacts = await store.list(testWorkspaceId);
    const otherContacts = await store.list(otherWorkspaceId);

    expect(primaryContacts).toHaveLength(demoContactFixtures.length);
    expect(otherContacts).toHaveLength(demoContactFixtures.length);
  });
});
