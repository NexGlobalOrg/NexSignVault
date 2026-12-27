/**
 * Canonical translation module mock used by NexSignVault component tests.
 *
 * @remarks
 * English labels return translation keys unchanged so assertions remain
 * locale-independent and deterministic.
 *
 */
const translationMock = {
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
    translateErrorCode: (code: string) => code,
  }),
};

export default translationMock;
