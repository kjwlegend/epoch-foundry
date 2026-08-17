import { useEffect, useRef } from "preact/hooks";
import { useTranslation } from "../../localization/localization-context";

interface PauseMenuProps {
  readonly open: boolean;
  readonly inactive: boolean;
  readonly onResume: () => void;
  readonly onOpenSettings: () => void;
}

export function PauseMenu({
  open,
  inactive,
  onResume,
  onOpenSettings
}: PauseMenuProps) {
  const t = useTranslation();
  const resumeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open && !inactive) resumeButton.current?.focus();
  }, [inactive, open]);

  if (!open) return null;

  return (
    <section
      class={`pause-menu${inactive ? " is-inactive" : ""}`}
      aria-label={t("ui.pause.aria")}
      aria-hidden={inactive ? "true" : undefined}
      inert={inactive}
      data-testid="pause-menu"
    >
      <header class="pause-menu-heading">
        <p>{t("ui.pause.eyebrow")}</p>
        <h2>{t("ui.pause.title")}</h2>
        <span aria-hidden="true" />
      </header>
      <p class="pause-menu-description">{t("ui.pause.description")}</p>
      <div class="pause-menu-actions">
        <button
          ref={resumeButton}
          type="button"
          class="pause-menu-resume"
          onClick={onResume}
        >
          {t("ui.pause.resume")}
        </button>
        <button type="button" onClick={onOpenSettings}>
          {t("ui.pause.settings")}
        </button>
      </div>
      <p class="pause-menu-shortcut">
        <kbd>Esc</kbd> {t("ui.pause.escape")}
      </p>
    </section>
  );
}
