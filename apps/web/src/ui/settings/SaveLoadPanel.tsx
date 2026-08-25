import { useEffect, useRef, useState } from "preact/hooks";
import {
  currentEraLocalizationKey
} from "../../application/civilization/era-id";
import type { SaveManagementState } from "../../application/session/game-session";
import type { SaveFacts } from "../../application/session/save-management-model";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";

export interface SaveLoadPanelProps {
  readonly saveManagement: SaveManagementState;
  readonly onClose: () => void;
  readonly onCreateSlot: (name: string) => void;
  readonly onSwitchSlot: (slotId: string) => Promise<boolean>;
  readonly onRenameSlot: (slotId: string, name: string) => void;
  readonly onRestoreSlot: (slotId: string) => void;
  readonly onDeleteSlot: (slotId: string) => void;
  readonly onExportSlot: (slotId: string) => void;
  readonly onExportProtected: () => void;
  readonly onImportSlot: (serialized: string) => Promise<boolean>;
}

export function saveSlotCanEnter(options: {
  readonly hasSelection: boolean;
  readonly loadable: boolean;
  readonly protected: boolean;
  readonly storageAvailable: boolean;
  readonly operationPending: boolean;
}): boolean {
  return options.hasSelection &&
    options.loadable &&
    !options.protected &&
    options.storageAvailable &&
    !options.operationPending;
}

export function saveSlotLoadability(options: {
  readonly active: boolean;
  readonly protected: boolean;
  readonly hasData: boolean;
  readonly validatedLoadable: boolean | undefined;
}): "ready" | "pending-validation" | "unavailable" {
  if (options.protected) return "unavailable";
  if (options.active) return "ready";
  if (options.validatedLoadable === true) return "ready";
  if (options.validatedLoadable === false || !options.hasData) {
    return "unavailable";
  }
  return "pending-validation";
}

export function SaveLoadPanel({
  saveManagement,
  onClose,
  onCreateSlot,
  onSwitchSlot,
  onRenameSlot,
  onRestoreSlot,
  onDeleteSlot,
  onExportSlot,
  onExportProtected,
  onImportSlot
}: SaveLoadPanelProps) {
  const t = useTranslation();
  const locale = useLocale();
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const previousActiveSlotId = useRef(saveManagement.activeSlotId);
  const [selectedSlotId, setSelectedSlotId] = useState(
    saveManagement.activeSlotId || saveManagement.slots[0]?.id || null
  );
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<"success" | "failure" | null>(null);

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
  const selectedLoadability = selectedSlot
    ? saveSlotLoadability({
        active: selectedSlot.id === saveManagement.activeSlotId,
        protected: selectedProtected,
        hasData: selectedSlot.hasData,
        validatedLoadable:
          saveManagement.slotLoadable?.[selectedSlot.id]
      })
    : "unavailable";
  // Slot facts and loadability are asynchronous projections. While validation
  // is pending, a named canonical may still be attempted: GameSlotService is
  // the authoritative fail-closed decoder before it changes the active slot.
  const canEnter = saveSlotCanEnter({
    hasSelection: selectedSlot !== null,
    loadable: selectedLoadability !== "unavailable",
    protected: selectedProtected,
    storageAvailable: saveManagement.available,
    operationPending: saveManagement.operationPending
  });

  useEffect(() => {
    if (previousActiveSlotId.current !== saveManagement.activeSlotId) {
      previousActiveSlotId.current = saveManagement.activeSlotId;
      setSelectedSlotId(
        saveManagement.activeSlotId || saveManagement.slots[0]?.id || null
      );
      return;
    }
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

  function chooseIndex(index: number, focus = false): void {
    const slot = saveManagement.slots[index];
    if (!slot) return;
    setSelectedSlotId(slot.id);
    setRenaming(false);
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
    <div class="save-load-v3 save-load-v3--embedded">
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
            class="save-load-v3__list-actions"
            aria-label={t("ui.settings.secondary-actions")}
          >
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
              <button
                type="button"
                class="save-load-v3__list-action"
                onClick={() => setCreating(true)}
              >
                <span aria-hidden="true">＋</span>
                {t("ui.save-load.new-workshop")}
              </button>
            )}
            <label
              class={`save-load-v3__import save-load-v3__list-action${importing ? " is-pending" : ""}`}
              aria-disabled={
                importing ||
                saveManagement.operationPending ||
                !saveManagement.available
              }
            >
              <span aria-hidden="true">↥</span>
              <span>{importing ? t("ui.save-load.importing") : t("ui.settings.import")}</span>
              <input
                type="file"
                disabled={
                  importing ||
                  saveManagement.operationPending ||
                  !saveManagement.available
                }
                accept=".json,.epoch-foundry.json,.fluxloom.json,application/json"
                onChange={async (event) => {
                  const input = event.currentTarget;
                  const file = input.files?.[0];
                  if (!file) return;
                  setImporting(true);
                  setImportResult(null);
                  try {
                    const imported = await onImportSlot(await file.text());
                    setImportResult(imported ? "success" : "failure");
                  } catch {
                    setImportResult("failure");
                  } finally {
                    setImporting(false);
                    input.value = "";
                  }
                }}
              />
            </label>
          </div>

          {importResult && (
            <p
              class={`save-load-v3__import-result is-${importResult}`}
              role="status"
            >
              {t(`ui.save-load.import-${importResult}`)}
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
              ) : null}

              <div class="save-load-v3__cta-row" aria-label={t("ui.settings.secondary-actions") }>
                {!selectedProtected && (
                  <button
                    type="button"
                    class="save-load-v3__primary"
                    data-save-action-id="save.continue-selected-canonical"
                    data-save-slot-loadability={selectedLoadability}
                    disabled={!canEnter}
                    onClick={() => void enterSelected()}
                  >
                    <span class="save-load-v3__primary-label">
                      {t("ui.settings.continue-workshop")}
                    </span>
                  </button>
                )}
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
                <button
                  type="button"
                  data-save-action-id="save.restore-previous-backup"
                  disabled={
                    saveManagement.operationPending ||
                    selectedProtected ||
                    !selectedSlot.hasBackup
                  }
                  onClick={() => {
                    if (window.confirm(t("ui.settings.restore-confirm", {
                      name: selectedSlot.name
                    }))) {
                      onRestoreSlot(selectedSlot.id);
                    }
                  }}
                >
                  {t("ui.settings.restore")}
                </button>
                <button
                  type="button"
                  class="danger-button"
                  disabled={
                    saveManagement.operationPending ||
                    saveManagement.slots.length <= 1
                  }
                  onClick={() => {
                    if (window.confirm(t("ui.settings.delete-confirm", {
                      name: selectedSlot.name
                    }))) {
                      onDeleteSlot(selectedSlot.id);
                    }
                  }}
                >
                  {t("ui.settings.delete")}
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

            </>
          ) : (
            <p class="save-load-v3__unavailable">{t("ui.save-load.empty")}</p>
          )}
        </section>
      </div>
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
  const key = currentEraLocalizationKey(eraId);
  return key === null
    ? translate("ui.settings.save-summary.unknown-era")
    : translate(key);
}

function sumDelivered(facts: SaveFacts): number {
  return Object.values(facts.resourceTotals).reduce(
    (total, amount) => total + amount,
    0
  );
}
