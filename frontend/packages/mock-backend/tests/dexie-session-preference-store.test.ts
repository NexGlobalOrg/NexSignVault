import "fake-indexeddb/auto";

import { randomUUID } from "node:crypto";

import Dexie from "dexie";
import { expect, it } from "vitest";

import { DexieSessionPreferenceStore } from "@/session/adapters/persistence/dexie-session-preference-store.js";

/**
 * Saved IANA timezone identity used by preference persistence fixtures.
 *
 * @remarks It must survive a close/reopen cycle unchanged.
 *
 */
const SAO_PAULO_ZONE = "America/Sao_Paulo";

it("merges preferences across connections without sharing users", async () => {
  const name = `nexsignvault-session-test-${randomUUID()}`;
  const first = new DexieSessionPreferenceStore(name);
  const reopened = new DexieSessionPreferenceStore(name);
  try {
    expect(await first.read("user-one")).toBeNull();
    await first.write("user-one", { language: "pt-BR" });
    await first.write("user-one", {
      timeZone: { mode: "manual", zone: SAO_PAULO_ZONE },
    });
    first.close();
    expect(await reopened.read("user-one")).toEqual({
      language: "pt-BR",
      timeZone: { mode: "manual", zone: SAO_PAULO_ZONE },
    });
    expect(await reopened.read("user-two")).toBeNull();
  } finally {
    first.close();
    reopened.close();
    await Dexie.delete(name);
  }
});

it("migrates a legacy language-only row to Automatic timezone mode", async () => {
  const name = `nexsignvault-session-legacy-${randomUUID()}`;
  const legacy = new Dexie(name);
  legacy.version(1).stores({ preferences: "&userId" });
  await legacy.table("preferences").put({ userId: "user-one", language: "en" });
  legacy.close();
  const migrated = new DexieSessionPreferenceStore(name);
  try {
    expect(await migrated.read("user-one")).toEqual({
      language: "en",
      timeZone: { mode: "automatic" },
    });
  } finally {
    migrated.close();
    await Dexie.delete(name);
  }
});
