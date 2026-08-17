import { useEffect, useRef, useState } from "preact/hooks";
import type { SaveManagementState } from "../../application/session/game-session";
import type { SaveFacts } from "../../application/session/save-management-model";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";
import {
  loadSaveLoadUiAssets,
  type SaveLoadUiAssets
} from "./v5-save-load-manifest";

export interface SaveLoadPanelProps {
  readonly saveManagement: SaveManagementState;
  readonly onClose: () => void;
  readonly onCreateSlot: (name: string) => void;
  readonly onSwitchSlot: (slotId: string) => Promise<boolean>;
  readonly onRenameSlot: (slotId: string, name: string) => void;
  readonly onDeleteSlot: (slotId: string) => void;
  readonly onExportSlot: (slotId: string) => void;
  readonly onExportProtected: () => void;
  readonly onImportSlot: (serialized: string) => void;
}

export function SaveLoadPanel({
  saveManagement,
  onClose,
  onCreateSlot,
  onSwitchSlot,
  onRenameSlot,
  onDeleteSlot,
  onExportSlot,
  onExportProtected,
  onImportSlot
}: SaveLoadPanelProps) {
  const t = useTranslation();
  const locale = useLocale();
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [assets, setAssets] = useState<SaveLoadUiAssets | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState(
    saveManagement.activeSlotId || saveManagement.slots[0]?.id || null
  );
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  const selectedIndex = Math.max(
    0,
    saveManagement.slots.findIndex((slot) => slot.id === selectedSlotId)
  );
  const selectedSlot =
    saveManagement.slots[selectedIndex] ?? saveManagement.slots[0] ?? null;
  const selectedFacts = selectedSlot
    ? selectedSlot.id === saveManagement.activeSlotId
      ? saveManagement.activeFacts ?? null
      : saveManagement.slotFacts?.[selectedSlot.id] ?? null
    : null;
  const selectedProtected = Boolean(
    selectedSlot &&
      saveManagement.protectedRecovery?.slotId === selectedSlot.id
  );
  const canEnter = Boolean(
    selectedSlot &&
      selectedFacts &&
      !selectedProtected &&
      saveManagement.available &&
      !saveManagement.operationPending
  );

  useEffect(() => {
    let active = true;
    void loadSaveLoadUiAssets().then((value) => {
      if (active) setAssets(value);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (
      selectedSlotId &&
      saveManagement.slots.some((slot) => slot.id === selectedSlotId)
    ) {
      return;
    }
    setSelectedSlotId(
      saveManagement.activeSlotId || saveManagement.slots[0]?.id || null
    );
  }, [saveManagement.activeSlotId, saveManagement.slots, selectedSlotId]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      rowRefs.current[selectedIndex]?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const assetStyle = assets
    ? ({
        "--save-load-dialog-frame-image": `url("${assets.dialogFrameUrl}")`,
        "--save-load-dialog-frame-slice": String(24 * assets.density),
        "--save-load-primary-frame-image": `url("${assets.primaryButtonFrameUrl}")`,
        "--save-load-primary-slice-top": String(20 * assets.density),
        "--save-load-primary-slice-inline": String(22 * assets.density)
      } as Record<string, string>)
    : undefined;

  function chooseIndex(index: number, focus = false): void {
    const slot = saveManagement.slots[index];
    if (!slot) return;
    setSelectedSlotId(slot.id);
    setRenaming(false);
    setMoreOpen(false);
    if (focus) rowRefs.current[index]?.focus();
  }

  function handleRowKey(event: KeyboardEvent, index: number): void {
    let target: number | null = null;
    if (event.key === "ArrowDown") target = Math.min(index + 1, saveManagement.slots.length - 1);
    if (event.key === "ArrowUp") target = Math.max(index - 1, 0);
    if (event.key === "Home") target = 0;
    if (event.key === "End") target = saveManagement.slots.length - 1;
    if (target !== null) {
      event.preventDefault();
      chooseIndex(target, true);
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      chooseIndex(index);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      void enterSelected();
    }
  }

  async function enterSelected(): Promise<void> {
    if (!selectedSlot || !canEnter) return;
    if (selectedSlot.id === saveManagement.activeSlotId) {
      onClose();
      return;
    }
    if (await onSwitchSlot(selectedSlot.id)) onClose();
  }

  return (
    <div
      class="save-load-v3"
      data-assets={assets ? "ready" : "fallback"}
      style={assetStyle}
    >
      <header class="save-load-v3__header">
        <div>
          <p>{t("ui.save-load.kicker")}</p>
          <h2 id="settings-title">{t("ui.save-load.title")}</h2>
          <span>{t("ui.save-load.subtitle")}</span>
        </div>
        <button
          type="button"
          class="save-load-v3__close"
          aria-label={t("ui.settings.close")}
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <div class="save-load-v3__divider" aria-hidden="true">
        <span />
        {assets ? <img src={assets.headerOrnamentUrl} alt="" /> : <i />}
        <span />
      </div>

      <div class="save-load-v3__body" aria-busy={saveManagement.operationPending}>
        <section class="save-load-v3__list-pane" aria-labelledby="save-load-list-title">
          <div class="save-load-v3__pane-heading">
            <div>
              <p>{t("ui.save-load.list.kicker")}</p>
              <h3 id="save-load-list-title">{t("ui.save-load.list.title")}</h3>
            </div>
            <span>{saveManagement.slots.length}</span>
          </div>

          {!saveManagement.available && (
            <p class="save-load-v3__unavailable" role="status">
              {t("ui.settings.storage-unavailable")}
            </p>
          )}

          <div
            class="save-load-v3__slot-list"
            role="listbox"
            aria-label={t("ui.save-load.list.aria")}
          >
            {saveManagement.slots.map((slot, index) => {
              const selected = slot.id === selectedSlot?.id;
              const current = slot.id === saveManagement.activeSlotId;
              const facts = current
                ? saveManagement.activeFacts ?? null
                : saveManagement.slotFacts?.[slot.id] ?? null;
              return (
                <button
                  ref={(element) => {
                    rowRefs.current[index] = element;
                  }}
                  type="button"
                  role="option"
                  class={`save-load-v3__slot${selected ? " is-selected" : ""}`}
                  aria-selected={selected}
                  aria-current={current ? "true" : undefined}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => chooseIndex(index)}
                  onKeyDown={(event) => handleRowKey(event, index)}
                >
                  <span class="save-load-v3__slot-main">
                    <strong>{slot.name}</strong>
                    {current && <em>{t("ui.settings.active")}</em>}
                  </span>
                  <span class="save-load-v3__slot-meta">
                    <span>{formatEra(facts?.civilizationEraId ?? null, t)}</span>
                    <span>{t("ui.settings.updated", { value: formatDate(slot.updatedAtIso, locale) })}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div class="save-load-v3__list-actions">
            {creating ? (
              <form
                class="save-load-v3__inline-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!newName.trim()) return;
                  onCreateSlot(newName);
                  setNewName("");
                  setCreating(false);
                }}
              >
                <input
                  autoFocus
                  value={newName}
                  maxLength={40}
                  placeholder={t("ui.settings.new-name")}
                  aria-label={t("ui.settings.new-name")}
                  onInput={(event) => setNewName(event.currentTarget.value)}
                />
                <button type="submit">{t("ui.settings.create")}</button>
              </form>
            ) : (
              <button type="button" onClick={() => setCreating(true)}>
                {t("ui.save-load.new-workshop")}
              </button>
            )}
            <label class="save-load-v3__import">
              <span>{t("ui.settings.import")}</span>
              <input
                type="file"
                disabled={saveManagement.operationPending}
                accept=".json,.epoch-foundry.json,.fluxloom.json,application/json"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (!file) return;
                  void file.text().then(onImportSlot);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          </div>
        </section>

        <section class="save-load-v3__details" aria-live="polite">
          {selectedSlot ? (
            <>
              <div class="save-load-v3__detail-heading">
                <div>
                  <p>{t("ui.save-load.details.kicker")}</p>
                  <h3>{selectedSlot.name}</h3>
                </div>
                {selectedSlot.id === saveManagement.activeSlotId && (
                  <span>{t("ui.settings.active")}</span>
                )}
              </div>

              <dl class="save-load-v3__facts" aria-label={t("ui.save-load.details.aria") }>
                <Fact label={t("ui.settings.save-summary.duration")} value={selectedFacts ? formatDuration(selectedFacts.durationSeconds) : "—"} />
                <Fact label={t("ui.settings.save-summary.era")} value={formatEra(selectedFacts?.civilizationEraId ?? null, t)} />
                <Fact label={t("ui.settings.save-summary.buildings")} value={selectedFacts ? String(selectedFacts.buildingNodeCount) : "—"} />
                <Fact label={t("ui.settings.save-summary.resources")} value={selectedFacts ? String(sumDelivered(selectedFacts)) : "—"} />
                <Fact label={t("ui.save-load.created")} value={formatDate(selectedSlot.createdAtIso, locale)} />
                <Fact label={t("ui.save-load.updated")} value={formatDate(selectedSlot.updatedAtIso, locale)} />
              </dl>

              <p class="save-load-v3__local-note">
                {t("ui.save-load.local-notice")}
              </p>

              {selectedProtected && saveManagement.protectedRecovery ? (
                <div class="save-load-v3__protected" role="status">
                  <strong>{t("ui.save-load.protected.title")}</strong>
                  <span>{t("ui.save-load.protected.copy")}</span>
                  <button type="button" onClick={onExportProtected}>
                    {t("ui.settings.protected.export")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  class="save-load-v3__primary"
                  data-save-action-id="save.continue-selected-canonical"
                  disabled={!canEnter}
                  onClick={() => void enterSelected()}
                >
                  <span class="save-load-v3__primary-label">
                    {t("ui.settings.continue-workshop")}
                  </span>
                </button>
              )}

              <div class="save-load-v3__secondary" aria-label={t("ui.settings.secondary-actions") }>
                <button
                  type="button"
                  disabled={saveManagement.operationPending}
                  onClick={() => {
                    setRenameDraft(selectedSlot.name);
                    setRenaming((value) => !value);
                  }}
                >
                  {t("ui.settings.rename")}
                </button>
                <button
                  type="button"
                  disabled={saveManagement.operationPending || selectedProtected}
                  onClick={() => onExportSlot(selectedSlot.id)}
                >
                  {t("ui.settings.export")}
                </button>
                <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((value) => !value)}>
                  {t("ui.save-load.more")}
                </button>
              </div>

              {renaming && (
                <form
                  class="save-load-v3__inline-form save-load-v3__rename"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!renameDraft.trim()) return;
                    onRenameSlot(selectedSlot.id, renameDraft);
                    setRenaming(false);
                  }}
                >
                  <input
                    autoFocus
                    value={renameDraft}
                    maxLength={40}
                    aria-label={t("ui.settings.rename")}
                    onInput={(event) => setRenameDraft(event.currentTarget.value)}
                  />
                  <button type="submit">{t("ui.save-load.rename-confirm")}</button>
                </form>
              )}

              {moreOpen && (
                <div class="save-load-v3__danger">
                  <span>{t("ui.settings.danger.copy")}</span>
                  <button
                    type="button"
                    class="danger-button"
                    disabled={saveManagement.operationPending || saveManagement.slots.length <= 1}
                    onClick={() => {
                      if (window.confirm(t("ui.settings.delete-confirm", { name: selectedSlot.name }))) {
                        onDeleteSlot(selectedSlot.id);
                      }
                    }}
                  >
                    {t("ui.settings.delete")}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p class="save-load-v3__unavailable">{t("ui.save-load.empty")}</p>
          )}
        </section>
      </div>

      <footer class="save-load-v3__footer">
        <span>{t("ui.save-load.keys.navigate")}</span>
        <span>{t("ui.save-load.keys.enter")}</span>
        <span>{t("ui.save-load.keys.close")}</span>
      </footer>
    </div>
  );
}

function Fact({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const remainder = total % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function formatEra(
  eraId: string | null,
  translate: (key: string) => string
): string {
  if (!eraId) return translate("ui.settings.save-summary.unknown-era");
  const suffix = eraId.replace(/^era\./, "");
  const key = suffix === "fireseed" || suffix === "frontier"
    ? `ui.mvp.era.${suffix}`
    : `ui.technology.era.${suffix}`;
  const localized = translate(key);
  return localized === key
    ? translate("ui.settings.save-summary.unknown-era")
    : localized;
}

function sumDelivered(facts: SaveFacts): number {
  return Object.values(facts.resourceTotals).reduce(
    (total, amount) => total + amount,
    0
  );
}
