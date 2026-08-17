import type { ProtectedSaveRecovery } from "../../application/session/game-session";
import { useTranslation } from "../../localization/localization-context";

export function ProtectedSaveNotice({
  recovery,
  busy,
  onExport
}: {
  readonly recovery: ProtectedSaveRecovery;
  readonly busy: boolean;
  readonly onExport: () => void;
}) {
  const t = useTranslation();
  return (
    <aside
      class="protected-save-notice"
      aria-label={t("ui.settings.protected.aria")}
    >
      <div>
        <p class="eyebrow">
          {t("ui.settings.protected.eyebrow")}
        </p>
        <h4>{t("ui.settings.protected.title")}</h4>
      </div>
      <p>
        {t(
          recovery.reason === "unsupported-newer"
            ? "ui.settings.protected.newer"
            : recovery.reason === "unsupported-older"
              ? "ui.settings.protected.older"
              : "ui.settings.protected.unreadable",
          { name: recovery.slotName }
        )}
      </p>
      <p>
        {t("ui.settings.protected.size", {
          value: formatBytes(recovery.byteLength)
        })}
      </p>
      <p>{t("ui.settings.protected.paused")}</p>
      <button type="button" disabled={busy} onClick={onExport}>
        {t("ui.settings.protected.export")}
      </button>
    </aside>
  );
}

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  return `${(value / 1024).toFixed(1)} KiB`;
}
