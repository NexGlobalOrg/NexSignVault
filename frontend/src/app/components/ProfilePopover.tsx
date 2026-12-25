import { Button, Icon, Popover, ThemeSwitcher } from "@nex-ui/react";

import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Describes callbacks used by the profile popover.
 *
 * @remarks
 * Presentation actions delegate closure and notification behavior to the app.
 *
 */
interface ProfilePopoverProps {
  /**
   * Element that activated the profile menu.
   *
   * @remarks
   * Nex UI uses it to position the popover and restore focus.
   *
   */
  readonly anchorElement: HTMLElement;
  /**
   * Whether the selected menu remains visible.
   *
   * @remarks
   * The application shell keeps it mounted while its exit completes.
   *
   */
  readonly isOpen: boolean;
  /**
   * Callback invoked after the menu's exit transition.
   *
   * @remarks
   * The application shell removes the selected overlay from this callback.
   *
   */
  readonly onExitComplete: () => void;
  /**
   * Requests that the open profile dialog closes.
   *
   * @remarks
   * The shared popover invokes this callback on dismissal.
   *
   */
  readonly onClose: () => void;
  /**
   * Current session identity and workspace presentation.
   *
   * @remarks
   * These values are displayed only after the session request succeeds.
   *
   */
  readonly session: SessionViewModel | undefined;
  /**
   * Whether session loading failed.
   *
   * @remarks
   * The popover presents a localized recovery action in this state.
   *
   */
  readonly isSessionError: boolean;
  /**
   * Callback retrying a failed session request.
   *
   * @remarks
   * The retry action delegates request behavior to the query hook.
   *
   */
  readonly onRetrySession: () => void;
  /**
   * Updates the persisted session language preference.
   *
   * @remarks
   * The callback reaches the HTTP-backed session adapter.
   *
   */
  readonly updateLanguage: (language: "en" | "pt-BR") => Promise<boolean>;
}

/**
 * Resolves the profile heading from loaded session data and query state.
 *
 * @remarks
 * The helper keeps fallback selection independent from the popover markup.
 *
 * @param session - Current session presentation model.
 *
 * @param isSessionError - Whether session loading failed.
 *
 * @param translate - Translation function for the fallback labels.
 *
 * @returns The localized name or session state label.
 *
 */
function getProfileDisplayName(
  session: SessionViewModel | undefined,
  isSessionError: boolean,
  translate: ReturnType<typeof useNexSignVaultTranslation>["t"],
): string {
  const displayName = session?.user.displayName;
  const hasDisplayName = displayName !== undefined;
  if (hasDisplayName) {
    return displayName;
  }

  return translate(
    isSessionError ? "common:profile.loadError" : "common:profile.loading",
  );
}

/**
 * Renders the localized theme preference selector for the profile menu.
 *
 * @remarks
 * Theme state and persistence are owned by the independent Nex UI provider.
 *
 * @returns The accessible theme preference control.
 *
 */
function ProfileThemeSwitcher() {
  const { t } = useNexSignVaultTranslation();

  return (
    <ThemeSwitcher
      className="profile-theme-switcher"
      label={t("common:theme.label")}
      labels={{
        dark: t("common:theme.dark"),
        light: t("common:theme.light"),
        system: t("common:theme.system"),
      }}
    />
  );
}

/**
 * Presents the two supported session language preferences.
 *
 * @remarks
 * The update is HTTP-backed and only changes i18n after server success.
 *
 * @param props - Session update callback and current language.
 *
 * @param props.updateLanguage - HTTP-backed session preference callback.
 *
 * @returns Accessible language controls.
 *
 */
function ProfileLanguageSwitcher({
  updateLanguage,
}: Pick<ProfilePopoverProps, "updateLanguage">) {
  const { changeLanguage, language, t } = useNexSignVaultTranslation();
  /**
   * Persists and applies one supported session language.
   *
   * @remarks
   * i18n changes only after the HTTP-backed preference update succeeds.
   *
   * @param nextLanguage - Supported language selected in the profile menu.
   *
   * @returns Nothing; language state changes inside the i18n engine.
   *
   */
  const setLanguage = async (nextLanguage: "en" | "pt-BR") => {
    const wasUpdated = await updateLanguage(nextLanguage);
    const didUpdatePreference = wasUpdated;
    if (didUpdatePreference) await changeLanguage(nextLanguage);
  };
  const isEnglishSelected = language === "en";
  const isPortugueseSelected = language === "pt-BR";
  return (
    <div className="profile-language-switcher" role="group">
      <span>{t("common:language.label")}</span>
      <Button
        disabled={isEnglishSelected}
        onClick={() => {
          void setLanguage("en");
        }}
        size="sm"
        variant={isEnglishSelected ? "primary" : "secondary"}
      >
        {t("common:language.english")}
      </Button>
      <Button
        disabled={isPortugueseSelected}
        onClick={() => {
          void setLanguage("pt-BR");
        }}
        size="sm"
        variant={isPortugueseSelected ? "primary" : "secondary"}
      >
        {t("common:language.portugueseBrazil")}
      </Button>
    </div>
  );
}

/**
 * Renders unavailable profile actions with localized labels and icons.
 *
 * @remarks
 * The menu action list remains separate from the popover layout.
 *
 * @returns The profile action buttons.
 *
 */
function ProfileMenuActions() {
  const { t } = useNexSignVaultTranslation();
  const profileMenuItems = [
    {
      icon: "users",
      label: t("common:profile.myProfile"),
    },
    {
      icon: "circle-help",
      label: t("common:profile.help"),
    },
    {
      icon: "arrow-down-to-line",
      label: t("common:profile.signOut"),
    },
  ] as const;

  return profileMenuItems.map(({ icon, label }) => (
    <Button
      aria-label={`${label} — ${t("common:unavailable")}`}
      className="profile-menu-item"
      disabled
      key={label}
      size="sm"
      type="button"
      variant="ghost"
    >
      <Icon name={icon} size={15} /> {label}
    </Button>
  ));
}

/**
 * Renders the profile menu popover.
 *
 * @remarks
 * Profile, help, and sign-out controls show demonstration messages.
 *
 * @param props - Popover closure and toast callbacks.
 *
 * @param props.anchorElement - Button that opened the profile menu.
 *
 * @param props.onClose - Callback used to close the popover.
 *
 * @param props.onExitComplete - Callback after the exit transition.
 *
 * @param props.isOpen - Whether the popover is visible.
 *
 * @param props.isSessionError - Whether session loading failed.
 *
 * @param props.onRetrySession - Callback retrying session loading.
 *
 * @param props.session - Session presentation data for the profile heading.
 *
 * @param props.updateLanguage - HTTP-backed session language callback.
 *
 * @returns The rendered profile menu.
 *
 */
export function ProfilePopover({
  anchorElement,
  isSessionError,
  isOpen,
  onClose,
  onExitComplete,
  onRetrySession,
  session,
  updateLanguage,
}: ProfilePopoverProps) {
  const { t } = useNexSignVaultTranslation();

  return (
    <Popover
      align="end"
      anchorElement={anchorElement}
      className="profile-popover"
      id="profile-popover"
      labelledBy="profile-popover-title"
      onClose={onClose}
      onExitComplete={onExitComplete}
      open={isOpen}
    >
      <div className="profile-menu-heading">
        <span className="profile-avatar">{session?.user.initials ?? "—"}</span>
        <div>
          <strong id="profile-popover-title">
            {getProfileDisplayName(session, isSessionError, t)}
          </strong>
          <small>{session?.user.email ?? ""}</small>
        </div>
      </div>
      {isSessionError && (
        <div className="profile-session-error" role="alert">
          <span>{t("common:profile.loadErrorDetail")}</span>
          <Button
            onClick={onRetrySession}
            size="sm"
            type="button"
            variant="ghost"
          >
            {t("common:profile.retry")}
          </Button>
        </div>
      )}
      <ProfileThemeSwitcher />
      <ProfileLanguageSwitcher updateLanguage={updateLanguage} />
      <ProfileMenuActions />
    </Popover>
  );
}
