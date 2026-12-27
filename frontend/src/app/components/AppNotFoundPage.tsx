import { EmptyState } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Renders an explicit not-found state for an unsupported application route.
 *
 * @remarks The URL remains unchanged and the user can explicitly return home.
 *
 * @returns Accessible not-found content with a dashboard link.
 *
 */
export function AppNotFoundPage() {
  const { t } = useNexSignVaultTranslation();
  return (
    <main className="page-scroll">
      <EmptyState
        title={t("common:app.notFoundTitle")}
        detail={t("common:app.notFoundDetail")}
      />
      <a href="/">{t("common:app.goToDashboard")}</a>
    </main>
  );
}
