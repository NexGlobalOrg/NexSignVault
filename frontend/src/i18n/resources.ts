import enActivity from "@/locales/en/activity.json";
import enCommon from "@/locales/en/common.json";
import enDashboard from "@/locales/en/dashboard.json";
import enEnvelopes from "@/locales/en/envelopes.json";
import enErrors from "@/locales/en/errors.json";
import enNavigation from "@/locales/en/navigation.json";
import enNotifications from "@/locales/en/notifications.json";
import enSearch from "@/locales/en/search.json";
import enSecondary from "@/locales/en/secondary.json";
import enSettings from "@/locales/en/settings.json";
import ptBrActivity from "@/locales/pt-BR/activity.json";
import ptBrCommon from "@/locales/pt-BR/common.json";
import ptBrDashboard from "@/locales/pt-BR/dashboard.json";
import ptBrEnvelopes from "@/locales/pt-BR/envelopes.json";
import ptBrErrors from "@/locales/pt-BR/errors.json";
import ptBrNavigation from "@/locales/pt-BR/navigation.json";
import ptBrNotifications from "@/locales/pt-BR/notifications.json";
import ptBrSearch from "@/locales/pt-BR/search.json";
import ptBrSecondary from "@/locales/pt-BR/secondary.json";
import ptBrSettings from "@/locales/pt-BR/settings.json";

/**
 * English translation resources grouped by namespace.
 *
 * @remarks
 * This resource shape also defines the application's translation key types.
 *
 */
const englishResources = {
  activity: enActivity,
  common: enCommon,
  dashboard: enDashboard,
  envelopes: enEnvelopes,
  errors: enErrors,
  navigation: enNavigation,
  notifications: enNotifications,
  search: enSearch,
  secondary: enSecondary,
  settings: enSettings,
} as const;

/**
 * Brazilian Portuguese translation resources grouped by namespace.
 *
 * @remarks
 * The declaration is checked against the English resource shape.
 *
 */
const brazilianPortugueseResources = {
  activity: ptBrActivity,
  common: ptBrCommon,
  dashboard: ptBrDashboard,
  envelopes: ptBrEnvelopes,
  errors: ptBrErrors,
  navigation: ptBrNavigation,
  notifications: ptBrNotifications,
  search: ptBrSearch,
  secondary: ptBrSecondary,
  settings: ptBrSettings,
} satisfies typeof englishResources;

/**
 * Translation resources indexed by supported language.
 *
 * @remarks
 * The i18next initialization consumes these namespace collections.
 *
 */
export const nexSignVaultResources = {
  en: englishResources,
  ["pt-BR"]: brazilianPortugueseResources,
} as const;

/**
 * Identifies a language present in the translation resources.
 *
 * @remarks
 * Language identifiers are derived from the resource map.
 *
 */
export type NexSignVaultLanguage = keyof typeof nexSignVaultResources;
/**
 * Identifies a translation namespace.
 *
 * @remarks
 * Namespace names are derived from the English resources.
 *
 */
export type NexSignVaultNamespace = keyof (typeof nexSignVaultResources)["en"];
/**
 * Describes values passed with a translation request.
 *
 * @remarks
 * Named values may be strings or numbers, including a plural count.
 *
 */
export type NexSignVaultTranslationParameters = Readonly<
  Record<string, number | string>
>;

/**
 * Extracts the base name of a pluralized translation key.
 *
 * @remarks
 * Recognized suffixes follow the plural forms represented by i18next.
 *
 * @typeParam Key - Resource key to inspect for a plural suffix.
 *
 */
type BasePluralKey<Key extends string> = Key extends
  | `${infer Base}_zero`
  | `${infer Base}_one`
  | `${infer Base}_two`
  | `${infer Base}_few`
  | `${infer Base}_many`
  | `${infer Base}_other`
  ? Base
  : never;

/**
 * Derives dotted paths to string-valued entries in a resource object.
 *
 * @remarks
 * Plural entries also contribute their suffix-free base keys.
 *
 * @typeParam Value - Resource subtree whose paths are derived.
 *
 */
type TranslationKeyPath<Value> =
  Value extends Readonly<Record<string, unknown>>
    ? {
        [Key in keyof Value & string]: Value[Key] extends string
          ? Key | BasePluralKey<Key>
          : `${Key}.${TranslationKeyPath<Value[Key]>}`;
      }[keyof Value & string]
    : never;

/**
 * Represents a namespaced translation key from the English resources.
 *
 * @remarks
 * Nested paths are dot-separated and plural base keys are included.
 *
 */
export type NexSignVaultTranslationKey = {
  [Namespace in NexSignVaultNamespace]: `${Namespace}:${TranslationKeyPath<
    (typeof nexSignVaultResources)["en"][Namespace]
  >}`;
}[NexSignVaultNamespace];
