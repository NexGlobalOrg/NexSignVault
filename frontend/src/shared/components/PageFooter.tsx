import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { NexSignVaultTranslationKey } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Renders the application footer with page-specific detail text.
 *
 * @remarks
 * The detail is translated using the current language.
 *
 * @param root0 - Footer content selection.
 *
 * @param root0.detailKey - Translation key for the detail text.
 *
 * @returns The footer element.
 *
 */
export function PageFooter({
  detailKey,
}: {
  /**
   * Translation key for the page-specific footer detail.
   *
   * @remarks
   * It is resolved alongside the common brand text.
   *
   */
  readonly detailKey: NexSignVaultTranslationKey;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <footer className="page-footer">
      <span>
        NexSignVault <span className="footer-dot">·</span>{" "}
        {t("common:footer.brand")}
      </span>
      <span>{t(detailKey)}</span>
    </footer>
  );
}
