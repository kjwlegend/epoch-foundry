import type { AchievementSnapshot } from "@fluxloom/sim";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { useTranslation } from "../../localization/localization-context";
import type { Locale } from "../../localization/messages";

export interface AchievementChronicleDialogProps {
  readonly open: boolean;
  readonly journalShortcut: string;
  readonly pauseShortcut: string;
  readonly locale: Locale;
  readonly snapshot: AchievementSnapshot | null;
  readonly onClose: () => void;
}

/**
 * AppShell owns this modal. Rows are a pure projection of the root-public Sim
 * snapshot; the dialog never reconstructs progress or completion.
 */
export function AchievementChronicleDialog({
  open,
  journalShortcut,
  pauseShortcut,
  locale,
  snapshot,
  onClose
}: AchievementChronicleDialogProps) {
  const t = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [tab, setTab] = useState<"overview" | "all" | "completed">("overview");
  const visibleRows = useMemo(
    () => snapshot?.rows.filter((row) => tab !== "completed" || row.status === "completed") ?? [],
    [snapshot, tab]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      if (!dialog.open) dialog.showModal();
      closeButtonRef.current?.focus();
      return;
    }
    if (dialog.open) dialog.close();
    returnFocus.current?.focus();
    returnFocus.current = null;
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      class="achievement-chronicle-dialog"
      aria-labelledby="achievement-chronicle-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
    >
      <header class="achievement-chronicle-header">
        <div>
          <small>{t("ui.achievement.kicker")}</small>
          <h2 id="achievement-chronicle-title">
            {t("ui.achievement.title")}
          </h2>
          <p>{t("ui.achievement.section")}</p>
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          class="achievement-chronicle-close"
          aria-label={t("ui.achievement.close")}
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <nav class="achievement-chronicle-tabs" aria-label={t("ui.achievement.section")}>
        <button type="button" aria-current={tab === "overview" ? "page" : undefined} onClick={() => setTab("overview")}>
          {t("ui.achievement.overview")}
        </button>
        <button type="button" aria-current={tab === "all" ? "page" : undefined} onClick={() => setTab("all")}>
          {t("ui.achievement.all")}
        </button>
        <button type="button" aria-current={tab === "completed" ? "page" : undefined} onClick={() => setTab("completed")}>
          {t("ui.achievement.completed")}
        </button>
      </nav>

      {snapshot === null ? (
        <section class="achievement-chronicle-unavailable" role="status">
          <span class="achievement-chronicle-mark" aria-hidden="true">◇</span>
          <div>
            <small>{t("ui.achievement.no-authority")}</small>
            <h3>{t("ui.achievement.unavailable-title")}</h3>
            <p>{t("ui.achievement.unavailable-copy")}</p>
          </div>
        </section>
      ) : tab === "overview" ? (
        <section class="achievement-chronicle-overview" aria-label={t("ui.achievement.overview")}>
          <div class="achievement-chronicle-summary">
            <span aria-hidden="true">◇</span>
            <div>
              <strong>{snapshot.summary.completedTotal}</strong>
              <small>{t("ui.achievement.completed-count", { total: snapshot.summary.revealedTotal })}</small>
            </div>
          </div>
          <div class="achievement-chronicle-categories">
            {snapshot.categories.map((category) => {
              const rows = snapshot.rows.filter((row) => row.categoryId === category.categoryId);
              const complete = rows.filter((row) => row.status === "completed").length;
              return (
                <button type="button" key={category.categoryId} onClick={() => setTab("all")}>
                  <span class="achievement-category-glyph" aria-hidden="true">{categoryGlyph(category.categoryId)}</span>
                  <span>{t(category.localizationKey)}</span>
                  <strong>{complete}/{rows.length}</strong>
                </button>
              );
            })}
          </div>
          <ChronicleRows rows={snapshot.rows.filter((row) => row.status === "completed").slice(-4).reverse()} locale={locale} empty={t("ui.achievement.none-completed")} />
        </section>
      ) : (
        <section class="achievement-chronicle-list" aria-label={tab === "all" ? t("ui.achievement.all") : t("ui.achievement.completed")}>
          <ChronicleRows rows={visibleRows} locale={locale} empty={t("ui.achievement.none-completed")} />
        </section>
      )}

      <footer class="achievement-chronicle-footer">
        {t("ui.achievement.footer", {
          journal: journalShortcut,
          pause: pauseShortcut
        })}
      </footer>
    </dialog>
  );
}

function ChronicleRows({
  rows,
  locale,
  empty
}: {
  readonly rows: AchievementSnapshot["rows"];
  readonly locale: Locale;
  readonly empty: string;
}) {
  const t = useTranslation();
  if (rows.length === 0) return <p class="achievement-chronicle-empty">{empty}</p>;
  return (
    <ol class="achievement-chronicle-rows" aria-label={t("ui.achievement.records")}>
      {rows.map((row) => (
        <li key={row.achievementId} data-achievement-id={row.achievementId} data-achievement-status={row.status}>
          <span class={`achievement-row-state is-${row.status}`} aria-hidden="true">
            {row.status === "completed" ? "✓" : row.status === "unavailable" ? "—" : "◇"}
          </span>
          <div class="achievement-row-copy">
            <div>
              <strong>{localized(row.label, locale)}</strong>
              <small>{row.status === "completed" ? t("ui.achievement.status.completed") : row.status === "unavailable" ? t("ui.achievement.status.unavailable") : t("ui.achievement.status.in-progress")}</small>
            </div>
            <p>{localized(row.chronicleText, locale)}</p>
            {row.progress ? (
              <div class="achievement-row-progress" aria-label={`${row.progress.current}/${row.progress.target}`}>
                <i style={{ width: `${Math.round(row.progress.current / row.progress.target * 100)}%` }} />
                <span>{row.progress.current}/{row.progress.target}</span>
              </div>
            ) : row.unavailableReason ? (
              <em>{t("ui.achievement.history-unavailable")}</em>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

function localized(value: { readonly zhCN: string; readonly en: string | null }, locale: Locale): string {
  return locale === "zh-CN" ? value.zhCN : value.en ?? value.zhCN;
}

function categoryGlyph(categoryId: string): string {
  if (categoryId.includes("flowing")) return "⇢";
  if (categoryId.includes("earth")) return "◆";
  if (categoryId.includes("engineering")) return "⌘";
  if (categoryId.includes("diagnose")) return "◌";
  if (categoryId.includes("knowledge")) return "✦";
  return "◇";
}
