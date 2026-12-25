import "fake-indexeddb/auto";

import { randomUUID } from "node:crypto";

import Dexie from "dexie";
import { expect, it } from "vitest";

import { DexieSessionPreferenceStore } from "@/session/adapters/persistence/dexie-session-preference-store.js";

it("persists preferences across connections without sharing them between users", async () => {
  const name = `nexsignvault-session-test-${randomUUID()}`;
  const first = new DexieSessionPreferenceStore(name);
  const reopened = new DexieSessionPreferenceStore(name);
  try {
    expect(await first.read("user-one")).toBeNull();
    await first.write("user-one", "pt-BR");
    first.close();
    expect(await reopened.read("user-one")).toBe("pt-BR");
    expect(await reopened.read("user-two")).toBeNull();
  } finally {
    first.close();
    reopened.close();
    await Dexie.delete(name);
  }
});
