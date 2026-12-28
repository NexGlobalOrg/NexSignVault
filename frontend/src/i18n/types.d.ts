import "i18next";

import type { nexSignVaultResources } from "@/i18n/resources.js";

declare module "i18next" {
  /**
   * Connects i18next's type options to the application's resources.
   *
   * @remarks
   * English resources provide the key structure for typed translations.
   *
   */
  interface CustomTypeOptions {
    /**
     * Unqualified keys use the common namespace.
     *
     * @remarks
     * This matches the default namespace configured during initialization.
     *
     */
    defaultNS: "common";
    /**
     * Resource types are derived from the English namespace map.
     *
     * @remarks
     * The English resources define the typed key structure.
     *
     */
    resources: (typeof nexSignVaultResources)["en"];
    /**
     * Translation results do not use null as a return value.
     *
     * @remarks
     * The type option describes the translation result contract.
     *
     */
    returnNull: false;
  }
}
