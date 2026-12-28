import type { ContactStore } from "@/contacts/application/contact-store.js";
import { demoContactFixtures } from "@/contacts/data/demo-contact-fixtures.js";

/**
 * Ensures each showcase contact exists without overwriting workspace records.
 *
 * @remarks
 * Existing fixture IDs are left untouched so edits survive a browser restart;
 * missing records are added to support partial or older demo databases.
 *
 * @param store - Workspace-isolated contact persistence.
 *
 * @param workspaceId - Workspace receiving the demonstration contacts.
 *
 * @returns A promise that resolves after all missing records are persisted.
 *
 */
export async function initializeDemoContactFixtures(
  store: ContactStore,
  workspaceId: string,
): Promise<void> {
  const contacts = await store.list(workspaceId);
  const existingIds = new Set(contacts.map((contact) => contact.id));
  const missingFixtures = demoContactFixtures.filter(
    (fixture) => !existingIds.has(fixture.id),
  );

  for (const fixture of missingFixtures) {
    await store.create(workspaceId, fixture);
  }
}
