import type { SaveSlotSummary } from "../../application/session/browser-save-repository";
import {
  currentEraLocalizationKey
} from "../../application/civilization/era-id";
import type { SaveFacts } from "../../application/session/save-management-model";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";

interface SaveSlotCardProps {
  readonly slot: SaveSlotSummary;
  readonly draftName: string;
  readonly active: boolean;
  readonly protectedSave: boolean;
  readonly facts?: SaveFacts | null | undefined;
  readonly busy: boolean;
  readonly canDelete: boolean;
  readonly onDraftNameChange: (name: string) => void;
  readonly onRename: () => void;
  readonly onLoad: () => void;
  readonly onExport: () => void;
  readonly onRestore: () => void;
  readonly onDelete: () => void;
}

export function SaveSlotCard({
  slot,
  draftName,
  active,
  protectedSave,
  facts,
  busy,
  canDelete,
  onDraftNameChange,
  onRename,
  onLoad,
  onExport,
  onRestore,
  onDelete
}: SaveSlotCardProps) {
  const t = useTranslation();
  const locale = useLocale();
  return (
    <article
      class={`save-slot ${active ? "is-active" : ""}`}
      aria-current={active ? "true" : undefined}
      aria-label={slot.name}
    >
      <div class="save-slot-heading">
        <label class="save-slot-name-field">
          <span class="save-slot-name-label">
            {t("ui.settings.slot-name-editable")}
          </span>
          <input
            value={draftName}
            disabled={busy}
            maxLength={40}
            aria-label={`${t("ui.settings.rename")}: ${slot.name}`}
            onInput={(event) =>
              onDraftNameChange(event.currentTarget.value)
            }
          />
        </label>
        {active && (
          <span class="active-slot-label">
            {t("ui.settings.active")}
          </span>
        )}
      </div>
      <p>
        {t("ui.settings.updated", {
          value: formatDate(slot.updatedAtIso, locale)
        })}
        {slot.hasBackup &&
          ` · ${t("ui.settings.has-backup")}`}
        {protectedSave &&
          ` · ${t("ui.settings.protected.slot")}`}
      </p>
      {active && facts && (
        <dl class="save-slot-facts">
          <div>
            <dt>{t("ui.settings.save-summary.duration")}</dt>
            <dd>{formatDuration(facts.durationSeconds)}</dd>
          </div>
          <div>
            <dt>{t("ui.settings.save-summary.buildings")}</dt>
            <dd>{facts.buildingNodeCount}</dd>
          </div>
          <div>
            <dt>{t("ui.settings.save-summary.resources")}</dt>
            <dd>{Object.values(facts.resourceTotals).reduce((total, amount) => total + amount, 0)}</dd>
          </div>
          <div>
            <dt>{t("ui.settings.save-summary.era")}</dt>
            <dd>{formatEra(facts.civilizationEraId, t)}</dd>
          </div>
        </dl>
      )}
      <div class="save-slot-actions">
        <button
          type="button"
          class={`save-slot-continue-action${active ? " is-current" : ""}`}
          data-save-action-id="save.continue-selected-canonical"
          disabled={busy || active}
          onClick={onLoad}
          aria-label={active
            ? t("ui.settings.active")
            : t("ui.settings.continue-workshop-aria", { name: slot.name })}
        >
          {active
            ? t("ui.settings.active")
            : t("ui.settings.continue-workshop")}
        </button>
        <div class="save-slot-secondary-actions" aria-label={t("ui.settings.secondary-actions")}>
          <button type="button" disabled={busy} onClick={onRename}>
            {t("ui.settings.rename")}
          </button>
          <button
            type="button"
            disabled={busy || protectedSave}
            onClick={onExport}
          >
            {t("ui.settings.export")}
          </button>
        </div>
        <section class="save-slot-recovery-actions" aria-labelledby={`save-recovery-${slot.id}`}>
          <div>
            <h4 id={`save-recovery-${slot.id}`}>{t("ui.settings.recovery.title")}</h4>
            <p>{t("ui.settings.recovery.copy")}</p>
          </div>
          <button
            type="button"
            data-save-action-id="save.restore-previous-backup"
            disabled={busy || !slot.hasBackup}
            onClick={() => {
              if (
                window.confirm(
                  t("ui.settings.restore-confirm", {
                    name: slot.name
                  })
                )
              ) {
                onRestore();
              }
            }}
          >
            {t("ui.settings.restore")}
          </button>
        </section>
        <div class="save-slot-danger-actions">
          <span>{t("ui.settings.danger.copy")}</span>
          <button
            type="button"
            class="danger-button"
            data-save-action-id="save.delete-local-workshop"
            disabled={busy || !canDelete}
            onClick={() => {
              if (
                window.confirm(
                  t("ui.settings.delete-confirm", {
                    name: slot.name
                  })
                )
              ) {
                onDelete();
              }
            }}
          >
            {t("ui.settings.delete")}
          </button>
        </div>
      </div>
    </article>
  );
}

function formatDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const remainder = total % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function formatEra(
  eraId: string | null,
  translate: (key: string) => string
): string {
  const key = currentEraLocalizationKey(eraId);
  return key === null
    ? translate("ui.settings.save-summary.unknown-era")
    : translate(key);
}
